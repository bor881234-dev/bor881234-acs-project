# Parkly: concurrent double-booking protection for the same listing/slot
import os
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"


def reg():
    s = requests.Session()
    r = s.post(f"{API}/auth/register", json={"email": f"test_cc_{uuid.uuid4().hex[:8]}@example.com",
                                             "password": "TestPass123!", "name": "TEST cc"})
    assert r.status_code == 200
    return s


def test_concurrent_booking_only_one_wins():
    owner = reg()
    payload = {"name": "TEST_Concurrency", "address": "Testna 2", "lat": 46.05, "lng": 14.5, "type": "outdoor",
               "price_per_hour": 1.0, "photos": [],
               "availability": [{"weekday": d, "enabled": True, "start": "00:00", "end": "24:00"} for d in range(7)]}
    lid = owner.post(f"{API}/listings", json=payload).json()["id"]
    try:
        day = (datetime.now(ZoneInfo("Europe/Ljubljana")) + timedelta(days=4)).date().isoformat()
        drivers = [reg() for _ in range(6)]
        body = {"listing_id": lid, "date": day, "start": "23:00", "end": "24:00", "vehicle_plate": "LJ AB-123", "payment_method": "card"}
        with ThreadPoolExecutor(6) as ex:
            codes = list(ex.map(lambda s: s.post(f"{API}/bookings", json=body).status_code, drivers))
        print(codes)
        assert codes.count(200) == 1 and codes.count(409) == 5
        # cancel winner
        for s in drivers:
            for b in s.get(f"{API}/bookings/me").json():
                assert b["end_time"] == "24:00" and b["hours"] == 1.0
                s.post(f"{API}/bookings/{b['id']}/cancel")
    finally:
        owner.delete(f"{API}/listings/{lid}")
