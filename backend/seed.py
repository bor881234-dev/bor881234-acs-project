import logging
import os
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from auth import hash_password
from db import db
from models import Booking, DaySchedule, Listing, User, now_utc
from payments import provider

logger = logging.getLogger(__name__)
TZ = ZoneInfo("Europe/Ljubljana")
IMG = "https://static.prod-images.emergentagent.com/jobs/7c3356ef-4be6-4322-8b68-f0f40f5c8c33/images/"
P = {
    "garage": IMG + "40b196300584e6cf1ecb93e07d2f4788f497afce983a8ac6fc2e02e6ac27f52d.jpeg",
    "ev": IMG + "e09315cc843c6ed2e003113fb6be566396003dbdcf004cff2fa4cfc451d4c34c.jpeg",
    "covered1": IMG + "2b32d362cbb0850835930a0892892e77727e4501772fbad610c4dd81a08e99cd.jpeg",
    "covered2": IMG + "8b4593c5a6cd7609b1de6b60bc8bddaac3f1af404ef993b2e03ac2fc99d35e50.jpeg",
    "outdoor1": IMG + "49913223aa99933f0a6f3a1e546c5f0398e9c6554b81f2a8aea076b1e60e12d3.jpeg",
    "outdoor2": IMG + "ed5f22c78e1be32fb77cd3ad3908e1726c6e54f45e73ec5d2349c08fb20b51aa.jpeg",
}
DEMO_NOTE = " Demonstracijska ponudba – ni preverjena resnična ponudba."


def week(start="07:00", end="22:00", days=range(7)):
    return [DaySchedule(weekday=d, enabled=d in days, start=start, end=end) for d in range(7)]


ALL_DAY = week("00:00", "24:00")
LISTINGS = [
    ("Garaža ob Kongresnem trgu", "Slovenska cesta 15", "Center", 46.0503, 14.5036, "garage", 3.0,
     ["ev_charging", "cameras", "access_24_7", "lighting"], [P["garage"], P["ev"]], ALL_DAY,
     "Podzemna garaža v osrčju mesta, le nekaj korakov od Kongresnega trga in Tromostovja. Dostop z daljinskim upravljalnikom, ki ga prejmete ob prihodu."),
    ("Dvoriščno mesto pod Gradom", "Stari trg 20", "Center", 46.0472, 14.5068, "outdoor", 2.5,
     ["cameras", "gated"], [P["outdoor1"]], week("07:00", "23:00"),
     "Mirno zaprto dvorišče v starem mestnem jedru. Idealno za obisk Ljubljanskega gradu, restavracij in prireditev."),
    ("Pokrito mesto Bežigrad", "Dunajska cesta 56", "Bežigrad", 46.0683, 14.5108, "covered", 1.8,
     ["cameras", "lighting"], [P["covered2"]], week("06:00", "22:00"),
     "Pokrito parkirno mesto pod stanovanjskim blokom ob Dunajski cesti. Odlična povezava z avtobusi in hiter dostop do obvoznice."),
    ("Garaža pri Stožicah", "Vojkova cesta 100", "Bežigrad", 46.0789, 14.5198, "garage", 1.5,
     ["ev_charging", "access_24_7", "wide_spot"], [P["ev"], P["garage"]], ALL_DAY,
     "Široko garažno mesto s polnilnico za električna vozila v bližini Športnega parka Stožice. Primerno tudi za večja vozila."),
    ("Nadstrešek na Viču", "Tržaška cesta 40", "Vič", 46.0452, 14.4871, "covered", 1.4,
     ["lighting"], [P["covered1"]], week("07:00", "20:00", range(5)),
     "Nadstrešek ob družinski hiši, zaščiten pred dežjem in točo. Na voljo med delavniki, blizu Fakultete za elektrotehniko."),
    ("Parkirno mesto Šiška", "Celovška cesta 120", "Šiška", 46.0691, 14.4869, "outdoor", 1.2,
     ["lighting"], [P["outdoor2"]], week("06:00", "22:00"),
     "Označeno zunanje parkirno mesto ob poslovni stavbi v Šiški. Hiter dostop do centra in Tivolija."),
    ("Parkirišče BTC Vzhod", "Šmartinska cesta 152", "BTC", 46.0662, 14.5468, "outdoor", 1.0,
     ["cameras", "wide_spot"], [P["outdoor2"], P["outdoor1"]], week("08:00", "21:00"),
     "Rezervirano mesto v bližini nakupovalnega središča BTC City. Brez iskanja prostora ob sobotnih nakupih."),
    ("Mirno mesto v Trnovem", "Eipprova ulica 10", "Trnovo", 46.0428, 14.5039, "outdoor", 2.0,
     ["gated"], [P["outdoor1"]], week("08:00", "24:00"),
     "Zasebno mesto na zaprtem dvorišču v Trnovem, ob kavarnah na Eipprovi ulici in blizu Ljubljanice."),
    ("Garaža Moste z EV polnilnico", "Zaloška cesta 50", "Moste", 46.0561, 14.5329, "garage", 1.6,
     ["ev_charging", "cameras", "access_24_7"], [P["ev"]], ALL_DAY,
     "Varna garaža z video nadzorom in polnilnico 11 kW. Polnjenje je vključeno v ceno najema."),
    ("Pokrito mesto ob Tivoliju", "Tivolska cesta 30", "Center", 46.0578, 14.5002, "covered", 2.8,
     ["cameras", "lighting", "access_24_7"], [P["covered2"], P["garage"]], ALL_DAY,
     "Pokrito mesto v bližini parka Tivoli, glavne železniške postaje in Cankarjevega doma. Dostop 24/7."),
]


async def ensure_user(email: str, password: str, name: str, role: str) -> str:
    doc = await db.users.find_one({"email": email})
    if doc:
        return str(doc["_id"])
    user = User(email=email, name=name, password_hash=hash_password(password), role=role,
                created_at=now_utc() - timedelta(days=200))
    res = await db.users.insert_one(user.to_mongo())
    return str(res.inserted_id)


def demo_booking(listing: Listing, user_id: str, days: int, start: str, end: str) -> Booking:
    day = (datetime.now(TZ) + timedelta(days=days)).date()
    midnight = datetime(day.year, day.month, day.day, tzinfo=TZ)
    sh, sm = map(int, start.split(":"))
    eh, em = map(int, end.split(":"))
    start_at = midnight + timedelta(hours=sh, minutes=sm)
    end_at = midnight + timedelta(hours=eh, minutes=em)
    hours = (end_at - start_at).total_seconds() / 3600
    subtotal = round(hours * listing.price_per_hour, 2)
    total = round(subtotal + 1.5, 2)
    return Booking(
        listing_id=listing.id, user_id=user_id, owner_id=listing.owner_id, listing_name=listing.name,
        listing_address=listing.address, listing_photo=listing.photos[0], lat=listing.lat, lng=listing.lng,
        date=day.isoformat(), start_time=start, end_time=end, start_at=start_at, end_at=end_at, hours=hours,
        price_per_hour=listing.price_per_hour, subtotal=subtotal, service_fee=1.5, total=total,
        vehicle_plate="LJ PK-123", payment=provider.charge(total, "card"),
    )


async def seed_all():
    owner_id = await ensure_user(os.environ["ADMIN_EMAIL"], os.environ["ADMIN_PASSWORD"], "Maja Novak", "admin")
    driver_id = await ensure_user(os.environ["DEMO_DRIVER_EMAIL"], os.environ["DEMO_DRIVER_PASSWORD"], "Luka Kovač", "user")
    if await db.listings.count_documents({"is_demo": True}) == 0:
        for name, addr, district, lat, lng, typ, price, feats, photos, avail, desc in LISTINGS:
            listing = Listing(name=name, address=addr, district=district, lat=lat, lng=lng, type=typ,
                              price_per_hour=price, features=feats, photos=photos, availability=avail,
                              description=desc + DEMO_NOTE, owner_id=owner_id, is_demo=True)
            await db.listings.insert_one(listing.to_mongo())
        logger.info("Seeded demo listings")
    if await db.bookings.count_documents({"user_id": driver_id}) == 0:
        docs = await db.listings.find({"is_demo": True}).sort("created_at", 1).to_list(3)
        if len(docs) >= 2:
            first, second = Listing.from_mongo(docs[0]), Listing.from_mongo(docs[1])
            for b in (demo_booking(first, driver_id, -5, "09:00", "12:00"),
                      demo_booking(second, driver_id, -2, "17:00", "19:30"),
                      demo_booking(first, driver_id, 3, "10:00", "13:00")):
                res = await db.bookings.insert_one(b.to_mongo())
                await db.payments.insert_one({"booking_id": str(res.inserted_id), "user_id": driver_id, **b.payment.model_dump()})
