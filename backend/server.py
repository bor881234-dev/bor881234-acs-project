import asyncio
import logging
import math
import os
import unicodedata
import uuid
from collections import defaultdict
from datetime import datetime, timedelta
from typing import Optional
from zoneinfo import ZoneInfo

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.responses import Response
from starlette.middleware.cors import CORSMiddleware

from auth import get_current_user, router as auth_router
from db import client, db
from models import Booking, BookingInput, Listing, ListingInput, User, WindowInput, now_utc
from payments import provider
from seed import seed_all
from storage import APP_NAME, get_object, init_storage, put_object

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

TZ = ZoneInfo("Europe/Ljubljana")
SERVICE_FEE = 1.50
MAX_DAYS_AHEAD = 90
IMAGE_TYPES = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}

app = FastAPI(title="Parkly API")
api = APIRouter(prefix="/api")
_locks = defaultdict(asyncio.Lock)


def to_min(t: str) -> int:
    try:
        h, m = t.split(":")
        h, m = int(h), int(m)
    except (ValueError, AttributeError):
        raise HTTPException(400, "Neveljaven format časa (pričakovano HH:MM)")
    if not (0 <= h <= 24 and 0 <= m < 60) or (h == 24 and m):
        raise HTTPException(400, "Neveljaven čas")
    return h * 60 + m


def parse_window(date: str, start: str, end: str, check_past: bool = True):
    try:
        day = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(400, "Neveljaven datum")
    s, e = to_min(start), to_min(end)
    if s >= e:
        raise HTTPException(400, "Končni čas mora biti po začetnem času")
    if e - s < 30:
        raise HTTPException(400, "Najkrajša rezervacija je 30 minut")
    midnight = datetime(day.year, day.month, day.day, tzinfo=TZ)
    start_at = (midnight + timedelta(minutes=s)).astimezone(ZoneInfo("UTC"))
    end_at = (midnight + timedelta(minutes=e)).astimezone(ZoneInfo("UTC"))
    if check_past and start_at <= now_utc():
        raise HTTPException(400, "Rezervacija v preteklosti ni mogoča. Izberite prihodnji čas.")
    if (day - datetime.now(TZ).date()).days > MAX_DAYS_AHEAD:
        raise HTTPException(400, f"Rezervirate lahko največ {MAX_DAYS_AHEAD} dni vnaprej")
    return day, s, e, start_at, end_at


def fits_schedule(listing: Listing, weekday: int, s: int, e: int) -> bool:
    d = next((x for x in listing.availability if x.weekday == weekday), None)
    return bool(d and d.enabled and to_min(d.start) <= s and e <= to_min(d.end))


def price_for(listing: Listing, start_at: datetime, end_at: datetime) -> dict:
    hours = round((end_at - start_at).total_seconds() / 3600, 2)
    subtotal = round(hours * listing.price_per_hour, 2)
    return {"hours": hours, "price_per_hour": listing.price_per_hour, "subtotal": subtotal,
            "service_fee": SERVICE_FEE, "total": round(subtotal + SERVICE_FEE, 2)}


def norm(text: str) -> str:
    return unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode().lower()


def haversine(lat1, lng1, lat2, lng2) -> float:
    p = math.pi / 180
    a = 0.5 - math.cos((lat2 - lat1) * p) / 2 + math.cos(lat1 * p) * math.cos(lat2 * p) * (1 - math.cos((lng2 - lng1) * p)) / 2
    return 12742 * math.asin(math.sqrt(a))


def oid(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise HTTPException(404, "Ni najdeno")


async def get_listing(listing_id: str, active_only: bool = True) -> Listing:
    query = {"_id": oid(listing_id)}
    if active_only:
        query["active"] = True
    listing = Listing.from_mongo(await db.listings.find_one(query))
    if not listing:
        raise HTTPException(404, "Parkirno mesto ne obstaja")
    return listing


async def conflict_ids(listing_ids: list, start_at: datetime, end_at: datetime) -> set:
    cursor = db.bookings.find({"listing_id": {"$in": listing_ids}, "status": "confirmed",
                               "start_at": {"$lt": end_at}, "end_at": {"$gt": start_at}}, {"listing_id": 1})
    return {d["listing_id"] async for d in cursor}


async def check_window(listing: Listing, body: WindowInput):
    day, s, e, start_at, end_at = parse_window(body.date, body.start, body.end)
    if not fits_schedule(listing, day.weekday(), s, e):
        raise HTTPException(409, "Parkirno mesto v izbranem terminu ni na voljo po urniku lastnika")
    if await conflict_ids([listing.id], start_at, end_at):
        raise HTTPException(409, "Izbrani termin je že zaseden. Izberite drug čas.")
    return start_at, end_at


async def owner_summary(owner_id: str) -> dict:
    doc = await db.users.find_one({"_id": oid(owner_id)})
    count = await db.listings.count_documents({"owner_id": owner_id, "active": True})
    if not doc:
        return {"name": "Lastnik", "member_since": None, "listings_count": count}
    return {"id": owner_id, "name": doc["name"], "member_since": doc.get("created_at"), "listings_count": count}


# Listings
@api.get("/")
async def root():
    return {"message": "Parkly API"}


@api.get("/listings")
async def search_listings(
    q: Optional[str] = None, date: Optional[str] = None, start: Optional[str] = None, end: Optional[str] = None,
    type: Optional[str] = None, min_price: Optional[float] = None, max_price: Optional[float] = None,
    features: Optional[str] = None, lat: Optional[float] = None, lng: Optional[float] = None,
):
    listings = [Listing.from_mongo(d) async for d in db.listings.find({"active": True}).sort("created_at", 1)]
    if type:
        types = set(type.split(","))
        listings = [x for x in listings if x.type in types]
    if min_price is not None:
        listings = [x for x in listings if x.price_per_hour >= min_price]
    if max_price is not None:
        listings = [x for x in listings if x.price_per_hour <= max_price]
    if features:
        wanted = set(features.split(","))
        listings = [x for x in listings if wanted.issubset(x.features)]
    if date and start and end:
        day, s, e, start_at, end_at = parse_window(date, start, end)
        listings = [x for x in listings if fits_schedule(x, day.weekday(), s, e)]
        taken = await conflict_ids([x.id for x in listings], start_at, end_at)
        listings = [x for x in listings if x.id not in taken]
    matched_by = None
    if q and q.strip():
        needle = norm(q.strip())
        text = [x for x in listings if needle in norm(f"{x.name} {x.address} {x.district} {x.city}")]
        if text or lat is None or lng is None:
            listings, matched_by = text, "text"
        else:
            listings = [x for x in listings if haversine(lat, lng, x.lat, x.lng) <= 3.0]
            matched_by = "distance"
    results = []
    for x in listings:
        item = x.model_dump()
        if lat is not None and lng is not None:
            item["distance_km"] = round(haversine(lat, lng, x.lat, x.lng), 2)
        results.append(item)
    if lat is not None and lng is not None and matched_by == "distance":
        results.sort(key=lambda r: r["distance_km"])
    return {"results": results, "count": len(results), "matched_by": matched_by}


@api.get("/listings/featured")
async def featured():
    docs = await db.listings.find({"active": True}).sort("price_per_hour", -1).to_list(6)
    return [Listing.from_mongo(d).model_dump() for d in docs]


@api.get("/listings/{listing_id}")
async def listing_detail(listing_id: str):
    listing = await get_listing(listing_id)
    now = now_utc()
    booked = await db.bookings.find(
        {"listing_id": listing.id, "status": "confirmed", "end_at": {"$gt": now}, "start_at": {"$lt": now + timedelta(days=14)}},
        {"date": 1, "start_time": 1, "end_time": 1, "_id": 0},
    ).sort("start_at", 1).to_list(100)
    return {**listing.model_dump(), "owner": await owner_summary(listing.owner_id), "booked_slots": booked}


@api.post("/listings")
async def create_listing(body: ListingInput, user: User = Depends(get_current_user)):
    listing = Listing(**body.model_dump(), owner_id=user.id)
    res = await db.listings.insert_one(listing.to_mongo())
    listing.id = str(res.inserted_id)
    return listing.model_dump()


async def own_listing(listing_id: str, user: User) -> Listing:
    listing = await get_listing(listing_id)
    if listing.owner_id != user.id:
        raise HTTPException(403, "Urejate lahko samo svoja parkirna mesta")
    return listing


@api.put("/listings/{listing_id}")
async def update_listing(listing_id: str, body: ListingInput, user: User = Depends(get_current_user)):
    await own_listing(listing_id, user)
    await db.listings.update_one({"_id": oid(listing_id)}, {"$set": body.model_dump()})
    return (await get_listing(listing_id)).model_dump()


@api.delete("/listings/{listing_id}")
async def delete_listing(listing_id: str, user: User = Depends(get_current_user)):
    await own_listing(listing_id, user)
    await db.listings.update_one({"_id": oid(listing_id)}, {"$set": {"active": False}})
    return {"ok": True}


# Bookings
@api.post("/bookings/quote")
async def quote(body: WindowInput):
    listing = await get_listing(body.listing_id)
    start_at, end_at = await check_window(listing, body)
    return {"available": True, **price_for(listing, start_at, end_at)}


@api.post("/bookings")
async def create_booking(body: BookingInput, user: User = Depends(get_current_user)):
    listing = await get_listing(body.listing_id)
    if listing.owner_id == user.id:
        raise HTTPException(400, "Lastnega parkirnega mesta ne morete rezervirati")
    plate = body.vehicle_plate.strip().upper()
    async with _locks[listing.id]:
        start_at, end_at = await check_window(listing, body)
        price = price_for(listing, start_at, end_at)
        payment = provider.charge(price["total"], body.payment_method)
        booking = Booking(
            listing_id=listing.id, user_id=user.id, owner_id=listing.owner_id, listing_name=listing.name,
            listing_address=listing.address, listing_photo=listing.photos[0] if listing.photos else "",
            lat=listing.lat, lng=listing.lng, date=body.date, start_time=body.start, end_time=body.end,
            start_at=start_at, end_at=end_at, vehicle_plate=plate, payment=payment, **price,
        )
        res = await db.bookings.insert_one(booking.to_mongo())
        booking.id = str(res.inserted_id)
    await db.payments.insert_one({"booking_id": booking.id, "user_id": user.id, **payment.model_dump()})
    return booking.out()


@api.get("/bookings/me")
async def my_bookings(user: User = Depends(get_current_user)):
    docs = await db.bookings.find({"user_id": user.id}).sort("start_at", -1).to_list(500)
    return [Booking.from_mongo(d).out() for d in docs]


async def visible_booking(booking_id: str, user: User) -> Booking:
    booking = Booking.from_mongo(await db.bookings.find_one({"_id": oid(booking_id)}))
    if not booking or user.id not in (booking.user_id, booking.owner_id):
        raise HTTPException(404, "Rezervacija ne obstaja")
    return booking


@api.get("/bookings/{booking_id}")
async def booking_detail(booking_id: str, user: User = Depends(get_current_user)):
    return (await visible_booking(booking_id, user)).out()


@api.post("/bookings/{booking_id}/cancel")
async def cancel_booking(booking_id: str, user: User = Depends(get_current_user)):
    booking = await visible_booking(booking_id, user)
    if booking.user_id != user.id:
        raise HTTPException(403, "Prekličete lahko samo svoje rezervacije")
    if not booking.out()["can_cancel"]:
        raise HTTPException(400, "Rezervacijo je mogoče preklicati najkasneje 1 uro pred začetkom")
    payment = provider.refund(booking.payment)
    await db.bookings.update_one({"_id": oid(booking_id)}, {"$set": {
        "status": "cancelled", "cancelled_at": now_utc(), "payment": payment.model_dump()}})
    await db.payments.update_one({"booking_id": booking_id}, {"$set": {"status": "refunded", "refunded_at": payment.refunded_at}})
    return (await visible_booking(booking_id, user)).out()


# Owner
@api.get("/owner/dashboard")
async def owner_dashboard(user: User = Depends(get_current_user)):
    listings = [Listing.from_mongo(d).model_dump() async for d in db.listings.find({"owner_id": user.id, "active": True}).sort("created_at", -1)]
    docs = await db.bookings.find({"owner_id": user.id}).sort("start_at", 1).to_list(1000)
    bookings = [Booking.from_mongo(d).out() for d in docs]
    renter_ids = list({ObjectId(b["user_id"]) for b in bookings})
    renters = {str(u["_id"]): u["name"] async for u in db.users.find({"_id": {"$in": renter_ids}}, {"name": 1})}
    for b in bookings:
        b["renter_name"] = renters.get(b["user_id"], "Uporabnik")
    upcoming = [b for b in bookings if b["phase"] in ("upcoming", "active")]
    completed = [b for b in bookings if b["phase"] == "completed"][::-1]
    month = datetime.now(TZ).strftime("%Y-%m")
    for item in listings:
        item["bookings_count"] = sum(1 for b in bookings if b["listing_id"] == item["id"] and b["status"] == "confirmed")
    return {
        "listings": listings, "upcoming": upcoming, "completed": completed,
        "stats": {
            "earnings_completed": round(sum(b["subtotal"] for b in completed), 2),
            "earnings_upcoming": round(sum(b["subtotal"] for b in upcoming), 2),
            "earnings_this_month": round(sum(b["subtotal"] for b in completed if b["date"].startswith(month)), 2),
            "active_listings": len(listings), "total_bookings": len(upcoming) + len(completed),
        },
    }


# Files
@api.post("/uploads")
async def upload(file: UploadFile = File(...), user: User = Depends(get_current_user)):
    ext = IMAGE_TYPES.get(file.content_type or "")
    if not ext:
        raise HTTPException(400, "Dovoljene so samo slike JPG, PNG ali WEBP")
    data = await file.read()
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(400, "Slika je prevelika (največ 8 MB)")
    path = f"{APP_NAME}/uploads/{user.id}/{uuid.uuid4()}.{ext}"
    try:
        result = await asyncio.to_thread(put_object, path, data, file.content_type)
    except Exception as exc:
        logger.error("Upload failed: %s", exc)
        raise HTTPException(502, "Nalaganje slike ni uspelo. Poskusite znova.")
    await db.files.insert_one({"storage_path": result["path"], "owner_id": user.id, "original_filename": file.filename,
                               "content_type": file.content_type, "size": result.get("size", len(data)),
                               "is_deleted": False, "created_at": now_utc()})
    return {"path": result["path"], "url": f"/api/files/{result['path']}"}


@api.get("/files/{path:path}")
async def download(path: str):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(404, "Datoteka ne obstaja")
    data, ctype = await asyncio.to_thread(get_object, path)
    return Response(content=data, media_type=record.get("content_type") or ctype,
                    headers={"Cache-Control": "public, max-age=86400"})


app.include_router(auth_router)
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        os.environ["FRONTEND_URL"],
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.1.13:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.login_attempts.create_index("identifier")
    await db.listings.create_index([("active", 1), ("owner_id", 1)])
    await db.bookings.create_index([("listing_id", 1), ("status", 1), ("start_at", 1), ("end_at", 1)])
    await db.bookings.create_index([("user_id", 1), ("start_at", -1)])
    await db.bookings.create_index("owner_id")
    await db.files.create_index("storage_path")
    await db.payments.create_index("booking_id")
    await seed_all()
    try:
        await asyncio.to_thread(init_storage)
        logger.info("Storage initialized")
    except Exception as exc:
        logger.error("Storage init failed: %s", exc)


@app.on_event("shutdown")
async def shutdown():
    client.close()
