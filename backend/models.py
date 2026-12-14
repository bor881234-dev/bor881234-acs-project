from datetime import datetime, timezone
from typing import Annotated, List, Literal, Optional

from bson import ObjectId
from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator

PyObjectId = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, ObjectId) else v)]

ParkingType = Literal["outdoor", "covered", "garage"]
FEATURES = {"ev_charging", "cameras", "access_24_7", "lighting", "wide_spot", "gated"}


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="ignore")
    id: Optional[PyObjectId] = Field(default=None, alias="_id")

    @classmethod
    def from_mongo(cls, doc):
        return cls.model_validate(doc) if doc else None

    def to_mongo(self) -> dict:
        data = self.model_dump(exclude={"id"})
        if self.id:
            data["_id"] = ObjectId(self.id)
        return data


class User(BaseDocument):
    email: str
    name: str
    phone: str = ""
    password_hash: str = ""
    role: str = "user"
    created_at: datetime = Field(default_factory=now_utc)

    def public(self) -> dict:
        return self.model_dump(exclude={"password_hash"})


class DaySchedule(BaseModel):
    weekday: int = Field(ge=0, le=6)
    enabled: bool = True
    start: str = "07:00"
    end: str = "22:00"

    @field_validator("start", "end")
    @classmethod
    def check_time(cls, v):
        h, m = v.split(":")
        if not (0 <= int(h) <= 24 and 0 <= int(m) < 60) or (int(h) == 24 and int(m) != 0):
            raise ValueError("Neveljaven čas")
        return f"{int(h):02d}:{int(m):02d}"


class ListingInput(BaseModel):
    name: str = Field(min_length=3, max_length=80)
    address: str = Field(min_length=3, max_length=120)
    district: str = Field(default="", max_length=60)
    city: str = "Ljubljana"
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    description: str = Field(default="", max_length=2000)
    photos: List[str] = Field(default_factory=list, max_length=10)
    type: ParkingType
    price_per_hour: float = Field(gt=0, le=100)
    features: List[str] = Field(default_factory=list)
    availability: List[DaySchedule]

    @field_validator("features")
    @classmethod
    def check_features(cls, v):
        return [f for f in v if f in FEATURES]

    @field_validator("availability")
    @classmethod
    def check_availability(cls, v):
        if len(v) != 7 or sorted(d.weekday for d in v) != list(range(7)):
            raise ValueError("Urnik mora vsebovati vseh 7 dni")
        for d in v:
            if d.enabled and d.start >= d.end:
                raise ValueError("Začetni čas mora biti pred končnim")
        if not any(d.enabled for d in v):
            raise ValueError("Izberite vsaj en razpoložljiv dan")
        return sorted(v, key=lambda d: d.weekday)


class Listing(BaseDocument, ListingInput):
    owner_id: str
    is_demo: bool = False
    active: bool = True
    created_at: datetime = Field(default_factory=now_utc)


class Payment(BaseModel):
    provider: str = "simulated"
    method: str
    status: str
    transaction_id: str
    amount: float
    currency: str = "EUR"
    paid_at: Optional[datetime] = None
    refunded_at: Optional[datetime] = None


class Booking(BaseDocument):
    listing_id: str
    user_id: str
    owner_id: str
    listing_name: str
    listing_address: str
    listing_photo: str = ""
    lat: float
    lng: float
    date: str
    start_time: str
    end_time: str
    start_at: datetime
    end_at: datetime
    hours: float
    price_per_hour: float
    subtotal: float
    service_fee: float
    total: float
    vehicle_plate: str
    status: str = "confirmed"
    payment: Payment
    created_at: datetime = Field(default_factory=now_utc)
    cancelled_at: Optional[datetime] = None

    def out(self) -> dict:
        data = self.model_dump()
        now = now_utc()
        if self.status == "cancelled":
            data["phase"] = "cancelled"
        elif now >= self.end_at:
            data["phase"] = "completed"
        elif now >= self.start_at:
            data["phase"] = "active"
        else:
            data["phase"] = "upcoming"
        data["can_cancel"] = data["phase"] == "upcoming" and (self.start_at - now).total_seconds() >= 3600
        return data


class WindowInput(BaseModel):
    listing_id: str
    date: str
    start: str
    end: str


class BookingInput(WindowInput):
    vehicle_plate: str = Field(min_length=4, max_length=12)
    payment_method: Literal["card", "apple_pay", "google_pay", "mbills"]


class RegisterInput(BaseModel):
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=2, max_length=80)


class LoginInput(BaseModel):
    email: str
    password: str


class ProfileInput(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    phone: str = Field(default="", max_length=30)


class ForgotInput(BaseModel):
    email: str


class ResetInput(BaseModel):
    token: str
    password: str = Field(min_length=8, max_length=128)
