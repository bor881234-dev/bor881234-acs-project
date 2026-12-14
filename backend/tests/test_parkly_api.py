# Parkly API regression tests: auth, listings search/CRUD, bookings (quote/create/conflict/cancel), owner dashboard, uploads
import io
import os
import uuid
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
TZ = ZoneInfo("Europe/Ljubljana")
OWNER = ("lastnik@parkly.si", "Lastnik123!")
DRIVER = ("voznik@parkly.si", "Voznik123!")


def day(n):
    return (datetime.now(TZ) + timedelta(days=n)).date().isoformat()


def login(email, pw):
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": email, "password": pw})
    if r.status_code != 200:
        pytest.skip(f"login failed {email}: {r.status_code} {r.text}")
    return s


def register(prefix):
    s = requests.Session()
    email = f"test_{prefix}_{uuid.uuid4().hex[:8]}@example.com"
    r = s.post(f"{API}/auth/register", json={"email": email, "password": "TestPass123!", "name": f"TEST {prefix}"})
    assert r.status_code == 200, r.text
    return s, r.json(), email


def listing_payload(name="TEST_Listing"):
    return {
        "name": name, "address": "Testna ulica 1", "district": "Center", "lat": 46.05, "lng": 14.50,
        "description": "TEST", "photos": [], "type": "garage", "price_per_hour": 2.0,
        "features": ["ev_charging", "bogus"],
        "availability": [{"weekday": d, "enabled": True, "start": "08:00", "end": "20:00"} for d in range(7)],
    }


# ---------- Auth ----------
class TestAuth:
    def test_login_sets_httponly_cookies(self):
        r = requests.post(f"{API}/auth/login", json={"email": DRIVER[0], "password": DRIVER[1]})
        assert r.status_code == 200
        assert r.json()["email"] == DRIVER[0]
        assert "password_hash" not in r.json()
        sc = r.headers.get("set-cookie", "").lower()
        assert "access_token" in sc and "httponly" in sc and "secure" in sc and "samesite=none" in sc

    def test_me_and_bearer(self):
        s = login(*DRIVER)
        assert s.get(f"{API}/auth/me").json()["email"] == DRIVER[0]
        tok = s.cookies.get("access_token")
        r = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {tok}"})
        assert r.status_code == 200

    def test_me_unauth(self):
        assert requests.get(f"{API}/auth/me").status_code == 401

    def test_register_duplicate_and_bad(self):
        s, u, email = register("dup")
        r = requests.post(f"{API}/auth/register", json={"email": email, "password": "TestPass123!", "name": "X Y"})
        assert r.status_code == 400
        r = requests.post(f"{API}/auth/register", json={"email": "bad-email@x", "password": "TestPass123!", "name": "X Y"})
        assert r.status_code == 422
        r = requests.post(f"{API}/auth/register", json={"email": "ok@x.si", "password": "short", "name": "X Y"})
        assert r.status_code == 422

    def test_profile_update(self):
        s, u, _ = register("prof")
        r = s.put(f"{API}/auth/me", json={"name": "TEST Novo Ime", "phone": "+386 40 123 456"})
        assert r.status_code == 200
        me = s.get(f"{API}/auth/me").json()
        assert me["name"] == "TEST Novo Ime" and me["phone"] == "+386 40 123 456"

    def test_forgot_reset_flow(self):
        s, u, email = register("reset")
        r = requests.post(f"{API}/auth/forgot-password", json={"email": email})
        assert r.status_code == 200
        token = r.json()["reset_token"]
        r = requests.post(f"{API}/auth/forgot-password", json={"email": "nobody_x@example.com"})
        assert r.status_code == 200 and "reset_token" not in r.json()
        r = requests.post(f"{API}/auth/reset-password", json={"token": token, "password": "NewPass456!"})
        assert r.status_code == 200
        r = requests.post(f"{API}/auth/reset-password", json={"token": token, "password": "NewPass789!"})
        assert r.status_code == 400  # token single use
        assert requests.post(f"{API}/auth/login", json={"email": email, "password": "NewPass456!"}).status_code == 200

    def test_bruteforce_lockout(self):
        s, u, email = register("lock")
        codes = [requests.post(f"{API}/auth/login", json={"email": email, "password": "wrong"}).status_code for _ in range(6)]
        assert codes[:5] == [401] * 5
        assert codes[5] == 429
        # correct password also locked
        assert requests.post(f"{API}/auth/login", json={"email": email, "password": "TestPass123!"}).status_code == 429

    def test_logout_and_refresh(self):
        s = login(*DRIVER)
        assert s.post(f"{API}/auth/refresh").status_code == 200
        r = s.post(f"{API}/auth/logout")
        assert r.status_code == 200
        assert s.get(f"{API}/auth/me").status_code == 401


# ---------- Listings search ----------
class TestSearch:
    def test_all_and_featured(self):
        r = requests.get(f"{API}/listings")
        assert r.status_code == 200
        demo = [x for x in r.json()["results"] if x.get("is_demo")]
        assert len(demo) == 10
        assert "_id" not in r.json()["results"][0]
        f = requests.get(f"{API}/listings/featured").json()
        assert 1 <= len(f) <= 6

    def test_text_search(self):
        r = requests.get(f"{API}/listings", params={"q": "Bežigrad"}).json()
        assert r["count"] >= 2 and all("Bežigrad" in x["district"] for x in r["results"])
        r = requests.get(f"{API}/listings", params={"q": "bezigrad"}).json()
        assert r["count"] >= 2
        r = requests.get(f"{API}/listings", params={"q": "BTC"}).json()
        assert any(x["name"] == "Parkirišče BTC Vzhod" for x in r["results"])

    def test_filters(self):
        r = requests.get(f"{API}/listings", params={"type": "garage"}).json()
        assert r["count"] >= 3 and all(x["type"] == "garage" for x in r["results"])
        r = requests.get(f"{API}/listings", params={"max_price": 1.5}).json()
        assert all(x["price_per_hour"] <= 1.5 for x in r["results"])
        r = requests.get(f"{API}/listings", params={"features": "ev_charging,access_24_7"}).json()
        assert r["count"] >= 3 and all({"ev_charging", "access_24_7"} <= set(x["features"]) for x in r["results"])

    def test_window_schedule_filter(self):
        # 23:00-23:30 -> only listings open late (ALL_DAY or Trnovo till 24:00)
        r = requests.get(f"{API}/listings", params={"date": day(5), "start": "23:00", "end": "23:30"}).json()
        names = {x["name"] for x in r["results"]}
        assert "Parkirno mesto Šiška" not in names
        assert "Garaža ob Kongresnem trgu" in names

    def test_window_invalid(self):
        assert requests.get(f"{API}/listings", params={"date": day(5), "start": "12:00", "end": "11:00"}).status_code == 400
        assert requests.get(f"{API}/listings", params={"date": day(-1), "start": "10:00", "end": "11:00"}).status_code == 400

    def test_detail_and_404(self):
        lid = requests.get(f"{API}/listings").json()["results"][0]["id"]
        d = requests.get(f"{API}/listings/{lid}").json()
        assert d["id"] == lid and "owner" in d and "booked_slots" in d
        assert requests.get(f"{API}/listings/abc").status_code == 404
        assert requests.get(f"{API}/listings/0123456789abcdef01234567").status_code == 404


# ---------- Listing CRUD + Bookings on a TEST listing ----------
class TestListingAndBookings:
    state = {}

    def test_01_create_listing(self):
        owner, ou, _ = register("owner")
        self.state["owner"] = owner
        r = owner.post(f"{API}/listings", json=listing_payload())
        assert r.status_code == 200, r.text
        L = r.json()
        assert L["features"] == ["ev_charging"] and L["owner_id"] == ou["id"]
        self.state["lid"] = L["id"]
        d = requests.get(f"{API}/listings/{L['id']}").json()
        assert d["name"] == "TEST_Listing"
        assert any(x["id"] == L["id"] for x in requests.get(f"{API}/listings", params={"q": "Testna"}).json()["results"])

    def test_02_listing_validation(self):
        p = listing_payload()
        p["availability"] = p["availability"][:5]
        assert self.state["owner"].post(f"{API}/listings", json=p).status_code == 422
        p = listing_payload()
        p["price_per_hour"] = 0
        assert self.state["owner"].post(f"{API}/listings", json=p).status_code == 422
        assert requests.post(f"{API}/listings", json=listing_payload()).status_code == 401

    def test_03_update_and_403(self):
        lid = self.state["lid"]
        p = listing_payload("TEST_Listing Updated")
        r = self.state["owner"].put(f"{API}/listings/{lid}", json=p)
        assert r.status_code == 200 and r.json()["name"] == "TEST_Listing Updated"
        assert requests.get(f"{API}/listings/{lid}").json()["name"] == "TEST_Listing Updated"
        other, _, _ = register("other")
        self.state["driver"] = other
        assert other.put(f"{API}/listings/{lid}", json=p).status_code == 403
        assert other.delete(f"{API}/listings/{lid}").status_code == 403

    def test_04_quote(self):
        lid = self.state["lid"]
        r = requests.post(f"{API}/bookings/quote", json={"listing_id": lid, "date": day(6), "start": "10:00", "end": "12:30"})
        assert r.status_code == 200, r.text
        q = r.json()
        assert q["hours"] == 2.5 and q["subtotal"] == 5.0 and q["service_fee"] == 1.5 and q["total"] == 6.5
        r = requests.post(f"{API}/bookings/quote", json={"listing_id": lid, "date": day(6), "start": "06:00", "end": "09:00"})
        assert r.status_code == 409  # outside schedule
        r = requests.post(f"{API}/bookings/quote", json={"listing_id": lid, "date": day(6), "start": "10:00", "end": "10:15"})
        assert r.status_code == 400

    def test_05_owner_cannot_book_own(self):
        r = self.state["owner"].post(f"{API}/bookings", json={"listing_id": self.state["lid"], "date": day(6), "start": "10:00",
                                                             "end": "12:00", "vehicle_plate": "LJ AB-123", "payment_method": "card"})
        assert r.status_code == 400

    def test_06_create_booking_and_conflict(self):
        drv = self.state["driver"]
        body = {"listing_id": self.state["lid"], "date": day(6), "start": "10:00", "end": "12:00",
                "vehicle_plate": "lj ab-123", "payment_method": "mbills"}
        r = drv.post(f"{API}/bookings", json=body)
        assert r.status_code == 200, r.text
        b = r.json()
        self.state["bid"] = b["id"]
        assert b["vehicle_plate"] == "LJ AB-123" and b["payment"]["status"] == "paid" and b["total"] == 5.5
        assert b["phase"] == "upcoming" and b["can_cancel"] is True
        # overlap
        r = drv.post(f"{API}/bookings", json={**body, "start": "11:00", "end": "13:00"})
        assert r.status_code == 409 and "že zaseden" in r.json()["detail"]
        # adjacent OK quote
        assert requests.post(f"{API}/bookings/quote", json={"listing_id": self.state["lid"], "date": day(6), "start": "12:00", "end": "13:00"}).status_code == 200
        # past
        r = drv.post(f"{API}/bookings", json={**body, "date": day(-1)})
        assert r.status_code == 400
        # bad payment method
        assert drv.post(f"{API}/bookings", json={**body, "payment_method": "cash"}).status_code == 422
        # unauth
        assert requests.post(f"{API}/bookings", json=body).status_code == 401

    def test_07_my_bookings_and_detail(self):
        drv = self.state["driver"]
        mine = drv.get(f"{API}/bookings/me").json()
        assert any(x["id"] == self.state["bid"] for x in mine)
        assert drv.get(f"{API}/bookings/{self.state['bid']}").status_code == 200
        # owner can view, stranger cannot
        assert self.state["owner"].get(f"{API}/bookings/{self.state['bid']}").status_code == 200
        stranger, _, _ = register("stranger")
        assert stranger.get(f"{API}/bookings/{self.state['bid']}").status_code == 404
        # booked slot visible in detail
        d = requests.get(f"{API}/listings/{self.state['lid']}").json()
        assert any(s["date"] == day(6) and s["start_time"] == "10:00" for s in d["booked_slots"])

    def test_08_owner_dashboard(self):
        dash = self.state["owner"].get(f"{API}/owner/dashboard").json()
        assert dash["stats"]["active_listings"] == 1
        assert any(b["id"] == self.state["bid"] and b["renter_name"].startswith("TEST") for b in dash["upcoming"])
        assert dash["listings"][0]["bookings_count"] == 1

    def test_09_cancel(self):
        drv = self.state["driver"]
        assert self.state["owner"].post(f"{API}/bookings/{self.state['bid']}/cancel").status_code == 403
        r = drv.post(f"{API}/bookings/{self.state['bid']}/cancel")
        assert r.status_code == 200
        b = r.json()
        assert b["status"] == "cancelled" and b["phase"] == "cancelled" and b["payment"]["status"] == "refunded"
        assert drv.post(f"{API}/bookings/{self.state['bid']}/cancel").status_code == 400
        # slot freed
        assert requests.post(f"{API}/bookings/quote", json={"listing_id": self.state["lid"], "date": day(6), "start": "10:00", "end": "12:00"}).status_code == 200

    def test_10_upload(self):
        owner = self.state["owner"]
        png = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082")
        r = owner.post(f"{API}/uploads", files={"file": ("t.png", io.BytesIO(png), "image/png")})
        assert r.status_code == 200, r.text
        url = r.json()["url"]
        g = requests.get(f"{BASE_URL}{url}")
        assert g.status_code == 200 and g.content == png
        r = owner.post(f"{API}/uploads", files={"file": ("t.txt", io.BytesIO(b"hi"), "text/plain")})
        assert r.status_code == 400
        assert requests.post(f"{API}/uploads", files={"file": ("t.png", io.BytesIO(png), "image/png")}).status_code == 401

    def test_11_soft_delete(self):
        lid = self.state["lid"]
        assert self.state["owner"].delete(f"{API}/listings/{lid}").status_code == 200
        assert requests.get(f"{API}/listings/{lid}").status_code == 404
        assert not any(x["id"] == lid for x in requests.get(f"{API}/listings").json()["results"])


# ---------- Demo accounts ----------
class TestDemoData:
    def test_owner_dashboard_demo(self):
        s = login(*OWNER)
        d = s.get(f"{API}/owner/dashboard").json()
        assert d["stats"]["active_listings"] >= 10
        assert len(d["completed"]) >= 2

    def test_driver_bookings(self):
        s = login(*DRIVER)
        mine = s.get(f"{API}/bookings/me").json()
        assert len(mine) >= 3
        assert {"completed", "upcoming"} <= {b["phase"] for b in mine}

    def test_owner_cannot_book_demo(self):
        s = login(*OWNER)
        lid = requests.get(f"{API}/listings").json()["results"][0]["id"]
        r = s.post(f"{API}/bookings", json={"listing_id": lid, "date": day(8), "start": "10:00", "end": "11:00",
                                            "vehicle_plate": "LJ AB-123", "payment_method": "card"})
        assert r.status_code == 400
