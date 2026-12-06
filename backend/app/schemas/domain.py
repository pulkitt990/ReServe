from pydantic import BaseModel, Field, field_serializer, field_validator
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from app.models.entities import UserRole, ListingStatus, FoodType


def to_naive_utc(value: Optional[datetime]) -> Optional[datetime]:
    """Convert aware datetimes to naive UTC for TIMESTAMP WITHOUT TIME ZONE columns."""
    if value is not None and value.tzinfo is not None:
        return value.astimezone(timezone.utc).replace(tzinfo=None)
    return value


class UserBase(BaseModel):
    email: str
    role: UserRole


class UserCreate(UserBase):
    password: str


class UserOut(UserBase):
    id: str
    full_name: Optional[str] = None
    auth_provider: str = "email"
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class RegisterRequest(BaseModel):
    email: str
    password: str = Field(min_length=6)
    role: UserRole = UserRole.DONOR
    full_name: Optional[str] = None
    organization_name: str = Field(min_length=2)
    donor_type: Optional[str] = "restaurant"
    registration_number: Optional[str] = None
    address: str = "Sector 18, Civic Hub"
    latitude: float = 28.5700
    longitude: float = 77.3200
    contact_phone: Optional[str] = None
    total_capacity_meals: int = Field(default=120, gt=0)


class LoginRequest(BaseModel):
    email: str
    password: str


class DemoLoginRequest(BaseModel):
    role: UserRole


class OAuthExchangeRequest(BaseModel):
    provider: str
    role: UserRole = UserRole.DONOR
    email: str
    full_name: Optional[str] = None
    organization_name: Optional[str] = None
    address: str = "Civic Center, Sector 18"
    contact_phone: Optional[str] = None


class OtpSendRequest(BaseModel):
    phone: str
    role: UserRole = UserRole.DONOR


class OtpVerifyRequest(BaseModel):
    phone: str
    code: str
    role: UserRole = UserRole.DONOR
    organization_name: Optional[str] = None


class UserSessionOut(BaseModel):
    id: str
    email: str
    full_name: Optional[str] = None
    role: UserRole
    auth_provider: str = "email"
    donor_id: Optional[str] = None
    ngo_id: Optional[str] = None
    organization_name: Optional[str] = None
    verified: bool = False
    registration_number: Optional[str] = None
    total_capacity_meals: Optional[int] = None
    current_capacity_meals: Optional[int] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    auth_mode: str = "live_jwt"
    user: UserSessionOut


class AuditLogOut(BaseModel):
    id: str
    actor_email: Optional[str] = None
    actor_role: Optional[str] = None
    action: str
    target_type: str
    target_id: Optional[str] = None
    detail: str
    created_at: datetime

    @field_serializer("created_at")
    def serialize_created_at(self, value: datetime) -> str:
        if value.tzinfo is None:
            return value.strftime("%Y-%m-%dT%H:%M:%SZ")
        return value.isoformat()

    class Config:
        from_attributes = True


class DonorBase(BaseModel):
    name: str
    donor_type: str
    address: str
    latitude: float
    longitude: float
    contact_phone: Optional[str] = None


class DonorCreate(DonorBase):
    pass


class DonorOut(DonorBase):
    id: str
    user_id: str
    verified: bool
    created_at: datetime

    class Config:
        from_attributes = True


class NGOBase(BaseModel):
    name: str
    registration_number: Optional[str] = None
    address: str
    latitude: float
    longitude: float
    contact_phone: Optional[str] = None
    total_capacity_meals: int = 100
    current_capacity_meals: int = 100


class NGOCreate(NGOBase):
    pass


class NGOOut(NGOBase):
    id: str
    user_id: str
    verified: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ListingBase(BaseModel):
    title: str
    food_type: FoodType
    quantity_meals: int = Field(gt=0, description="Quantity in meals must be greater than zero")
    description: Optional[str] = None
    pickup_address: str
    latitude: float
    longitude: float
    prep_time: datetime
    expiry_time: datetime
    photo_url: Optional[str] = None
    dietary_flags: List[str] = []
    allergens: List[str] = []
    storage_temp: Optional[str] = None
    packaging_condition: Optional[str] = None
    handover_code: Optional[str] = None
    pickup_notes: Optional[str] = None

    @field_validator("prep_time", "expiry_time", mode="after")
    @classmethod
    def normalize_listing_datetimes(cls, value: datetime) -> datetime:
        return to_naive_utc(value)


class ListingCreate(ListingBase):
    donor_id: Optional[str] = None  # If not provided, will default to current donor user


class ListingUpdate(BaseModel):
    title: Optional[str] = None
    food_type: Optional[FoodType] = None
    quantity_meals: Optional[int] = Field(None, gt=0)
    description: Optional[str] = None
    pickup_address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    prep_time: Optional[datetime] = None
    expiry_time: Optional[datetime] = None
    photo_url: Optional[str] = None
    dietary_flags: Optional[List[str]] = None
    allergens: Optional[List[str]] = None
    storage_temp: Optional[str] = None
    packaging_condition: Optional[str] = None
    handover_code: Optional[str] = None
    pickup_notes: Optional[str] = None

    @field_validator("prep_time", "expiry_time", mode="after")
    @classmethod
    def normalize_optional_datetimes(cls, value: Optional[datetime]) -> Optional[datetime]:
        return to_naive_utc(value)


class ListingStatusUpdate(BaseModel):
    status: ListingStatus
    handover_code: Optional[str] = None
    pickup_notes: Optional[str] = None


class ListingOut(ListingBase):
    id: str
    donor_id: str
    status: ListingStatus
    created_at: datetime
    updated_at: datetime
    minutes_to_expiry: float
    is_expired: bool
    donor_name: Optional[str] = None

    class Config:
        from_attributes = True


class AllocationOut(BaseModel):
    id: str
    listing_id: str
    ngo_id: str
    allocated_at: datetime
    picked_up_at: Optional[datetime] = None
    status: str
    evidence_json: Dict[str, Any]
    explanation_text: str
    model_version: str
    ngo_name: Optional[str] = None

    class Config:
        from_attributes = True
