import os
import re
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, Request, Response

from db import db
from models import ForgotInput, LoginInput, ProfileInput, RegisterInput, ResetInput, User

JWT_ALGORITHM = "HS256"
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
router = APIRouter(prefix="/api/auth")


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())


def _token(payload: dict, delta: timedelta) -> str:
    payload = {**payload, "exp": datetime.now(timezone.utc) + delta}
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, user: User):
    access = _token({"sub": user.id, "email": user.email, "type": "access"}, timedelta(minutes=15))
    refresh = _token({"sub": user.id, "type": "refresh"}, timedelta(days=7))
    response.set_cookie("access_token", access, httponly=True, secure=True, samesite="none", max_age=900, path="/")
    response.set_cookie("refresh_token", refresh, httponly=True, secure=True, samesite="none", max_age=604800, path="/")


def _decode(token: str, expected: str) -> dict:
    try:
        payload = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Seja je potekla")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Neveljaven žeton")
    if payload.get("type") != expected:
        raise HTTPException(401, "Neveljaven žeton")
    return payload


async def _load_user(user_id: str) -> User:
    try:
        doc = await db.users.find_one({"_id": ObjectId(user_id)})
    except InvalidId:
        doc = None
    if not doc:
        raise HTTPException(401, "Uporabnik ne obstaja")
    return User.from_mongo(doc)


async def get_current_user(request: Request) -> User:
    header = request.headers.get("Authorization", "")
    tokens = [t for t in (request.cookies.get("access_token"), header[7:] if header.startswith("Bearer ") else None) if t]
    if not tokens:
        raise HTTPException(401, "Prijava je obvezna")
    for i, token in enumerate(tokens):
        try:
            return await _load_user(_decode(token, "access")["sub"])
        except HTTPException:
            if i == len(tokens) - 1:
                raise


@router.post("/register")
async def register(body: RegisterInput, response: Response):
    email = body.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(422, "Neveljaven e-poštni naslov")
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Račun s tem e-poštnim naslovom že obstaja")
    user = User(email=email, name=body.name.strip(), password_hash=hash_password(body.password))
    res = await db.users.insert_one(user.to_mongo())
    user.id = str(res.inserted_id)
    set_auth_cookies(response, user)
    return user.public()


@router.post("/login")
async def login(body: LoginInput, request: Request, response: Response):
    email = body.email.strip().lower()
    forwarded = request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
    ident = f"{forwarded or (request.client.host if request.client else 'x')}:{email}"
    attempt = await db.login_attempts.find_one({"identifier": ident})
    now = datetime.now(timezone.utc)
    if attempt and attempt.get("locked_until") and attempt["locked_until"] > now:
        raise HTTPException(429, "Preveč neuspelih poskusov. Poskusite znova čez 15 minut.")
    doc = await db.users.find_one({"email": email})
    if not doc or not verify_password(body.password, doc.get("password_hash", "")):
        count = (attempt or {}).get("count", 0) + 1
        update = {"count": count, "updated_at": now}
        if count >= 5:
            update = {"count": 0, "locked_until": now + timedelta(minutes=15), "updated_at": now}
        await db.login_attempts.update_one({"identifier": ident}, {"$set": update}, upsert=True)
        raise HTTPException(401, "Napačen e-poštni naslov ali geslo")
    await db.login_attempts.delete_many({"identifier": ident})
    user = User.from_mongo(doc)
    set_auth_cookies(response, user)
    return user.public()


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/", secure=True, samesite="none")
    response.delete_cookie("refresh_token", path="/", secure=True, samesite="none")
    return {"ok": True}


@router.get("/me")
async def me(user: User = Depends(get_current_user)):
    return user.public()


@router.put("/me")
async def update_me(body: ProfileInput, user: User = Depends(get_current_user)):
    await db.users.update_one({"_id": ObjectId(user.id)}, {"$set": {"name": body.name.strip(), "phone": body.phone.strip()}})
    return (await _load_user(user.id)).public()


@router.post("/refresh")
async def refresh(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(401, "Prijava je obvezna")
    user = await _load_user(_decode(token, "refresh")["sub"])
    set_auth_cookies(response, user)
    return user.public()


@router.post("/forgot-password")
async def forgot_password(body: ForgotInput):
    email = body.email.strip().lower()
    doc = await db.users.find_one({"email": email})
    result = {"message": "Če račun obstaja, smo pripravili povezavo za ponastavitev gesla."}
    if doc:
        token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one({
            "token": token, "user_id": str(doc["_id"]), "used": False,
            "expires_at": datetime.now(timezone.utc) + timedelta(hours=1),
        })
        result["reset_token"] = token
    return result


@router.post("/reset-password")
async def reset_password(body: ResetInput):
    rec = await db.password_reset_tokens.find_one({"token": body.token})
    if not rec or rec.get("used") or rec["expires_at"] < datetime.now(timezone.utc):
        raise HTTPException(400, "Povezava za ponastavitev je neveljavna ali je potekla")
    await db.users.update_one({"_id": ObjectId(rec["user_id"])}, {"$set": {"password_hash": hash_password(body.password)}})
    await db.password_reset_tokens.update_one({"_id": rec["_id"]}, {"$set": {"used": True}})
    return {"message": "Geslo je bilo uspešno spremenjeno"}
