import secrets
import time
from typing import Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_user,
    get_password_hash,
    verify_password,
)
from app.models.entities import AuditLog, Donor, NGO, User, UserRole
from app.schemas.domain import (
    DemoLoginRequest,
    LoginRequest,
    OAuthExchangeRequest,
    OtpSendRequest,
    OtpVerifyRequest,
    RegisterRequest,
    TokenResponse,
    UserSessionOut,
)

router = APIRouter()

# In-memory OTP challenge store for sandbox / dev phone sign-in (5-minute TTL, max 5 attempts)
_OTP_STORE: Dict[str, Dict] = {}


def _build_session_out(user: User) -> UserSessionOut:
    org_name = None
    verified = user.role == UserRole.ADMIN
    donor_id = None
    ngo_id = None
    reg_no = None
    total_cap = None
    curr_cap = None

    if user.donor:
        donor_id = user.donor.id
        org_name = user.donor.name
        verified = user.donor.verified
    elif user.ngo:
        ngo_id = user.ngo.id
        org_name = user.ngo.name
        verified = user.ngo.verified
        reg_no = user.ngo.registration_number
        total_cap = user.ngo.total_capacity_meals
        curr_cap = user.ngo.current_capacity_meals
    elif user.role == UserRole.ADMIN:
        org_name = "ReServe Network Ops"

    return UserSessionOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        auth_provider=user.auth_provider,
        donor_id=donor_id,
        ngo_id=ngo_id,
        organization_name=org_name,
        verified=verified,
        registration_number=reg_no,
        total_capacity_meals=total_cap,
        current_capacity_meals=curr_cap,
    )


async def _load_user_with_orgs(db: AsyncSession, user_id: str) -> User:
    stmt = (
        select(User)
        .options(selectinload(User.donor), selectinload(User.ngo))
        .where(User.id == user_id)
    )
    res = await db.execute(stmt)
    return res.scalar_one()


async def _record_audit(
    db: AsyncSession,
    user: Optional[User],
    action: str,
    target_type: str,
    target_id: Optional[str],
    detail: str,
):
    log = AuditLog(
        actor_user_id=user.id if user else None,
        actor_email=user.email if user else None,
        actor_role=user.role.value if user else None,
        action=action,
        target_type=target_type,
        target_id=target_id,
        detail=detail,
    )
    db.add(log)
    await db.commit()


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    if payload.role == UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin accounts cannot be self-registered. Contact a platform administrator.",
        )

    normalized_email = payload.email.strip().lower()
    existing = await db.execute(select(User).where(User.email == normalized_email))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=normalized_email,
        full_name=payload.full_name or payload.organization_name,
        hashed_password=get_password_hash(payload.password),
        role=payload.role,
        auth_provider="email",
        is_active=True,
    )
    db.add(user)
    await db.flush()

    if payload.role == UserRole.DONOR:
        donor = Donor(
            user_id=user.id,
            name=payload.organization_name.strip(),
            donor_type=payload.donor_type or "restaurant",
            address=payload.address,
            latitude=payload.latitude,
            longitude=payload.longitude,
            contact_phone=payload.contact_phone,
            verified=True,
        )
        db.add(donor)
    elif payload.role == UserRole.NGO:
        ngo = NGO(
            user_id=user.id,
            name=payload.organization_name.strip(),
            registration_number=payload.registration_number or f"NGO-{secrets.randbelow(9000) + 1000}",
            address=payload.address,
            latitude=payload.latitude,
            longitude=payload.longitude,
            contact_phone=payload.contact_phone,
            total_capacity_meals=payload.total_capacity_meals,
            current_capacity_meals=payload.total_capacity_meals,
            verified=False,
        )
        db.add(ngo)

    await db.commit()
    loaded = await _load_user_with_orgs(db, user.id)
    await _record_audit(
        db,
        loaded,
        "user_registered",
        "user",
        loaded.id,
        f"Registered {loaded.role.value} account for {payload.organization_name.strip()}",
    )

    token = create_access_token({"sub": loaded.id, "role": loaded.role.value})
    return TokenResponse(
        access_token=token,
        auth_mode="live_jwt",
        user=_build_session_out(loaded),
    )


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    stmt = (
        select(User)
        .options(selectinload(User.donor), selectinload(User.ngo))
        .where(User.email == normalized_email)
    )
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated.",
        )

    token = create_access_token({"sub": user.id, "role": user.role.value})
    return TokenResponse(
        access_token=token,
        auth_mode="live_jwt",
        user=_build_session_out(user),
    )


@router.post("/demo-login", response_model=TokenResponse)
async def demo_login(payload: DemoLoginRequest, db: AsyncSession = Depends(get_db)):
    if not settings.ALLOW_DEMO_AUTH:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo authentication is disabled in this environment.",
        )

    email_map = {
        UserRole.DONOR: "greenbistro@reserve.local",
        UserRole.NGO: "hopehaven@reserve.local",
        UserRole.ADMIN: "admin@reserve.local",
    }
    target_email = email_map[payload.role]
    stmt = (
        select(User)
        .options(selectinload(User.donor), selectinload(User.ngo))
        .where(User.email == target_email)
    )
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user:
        from app.seed import seed
        await seed()
        res = await db.execute(stmt)
        user = res.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Demo persona account is not initialized.",
        )

    token = create_access_token({"sub": user.id, "role": user.role.value, "demo": True})
    return TokenResponse(
        access_token=token,
        auth_mode="demo_jwt",
        user=_build_session_out(user),
    )


@router.post("/oauth", response_model=TokenResponse)
async def oauth_exchange(payload: OAuthExchangeRequest, db: AsyncSession = Depends(get_db)):
    provider = payload.provider.strip().lower()
    if provider not in {"google", "microsoft", "github"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported OAuth provider.",
        )

    normalized_email = payload.email.strip().lower()
    stmt = (
        select(User)
        .options(selectinload(User.donor), selectinload(User.ngo))
        .where(User.email == normalized_email)
    )
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if payload.role == UserRole.ADMIN and (not user or user.role != UserRole.ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges cannot be granted via social sign-in.",
        )

    if not user:
        org_title = (
            payload.organization_name
            or payload.full_name
            or f"{provider.title()} Partner Org"
        )
        user = User(
            email=normalized_email,
            full_name=payload.full_name or org_title,
            hashed_password=get_password_hash(secrets.token_urlsafe(24)),
            role=payload.role,
            auth_provider=provider,
            is_active=True,
        )
        db.add(user)
        await db.flush()

        if payload.role == UserRole.DONOR:
            db.add(
                Donor(
                    user_id=user.id,
                    name=org_title,
                    donor_type="restaurant",
                    address=payload.address,
                    latitude=28.5700,
                    longitude=77.3200,
                    contact_phone=payload.contact_phone,
                    verified=True,
                )
            )
        elif payload.role == UserRole.NGO:
            db.add(
                NGO(
                    user_id=user.id,
                    name=org_title,
                    registration_number=f"NGO-{secrets.randbelow(9000) + 1000}",
                    address=payload.address,
                    latitude=28.5750,
                    longitude=77.3250,
                    contact_phone=payload.contact_phone,
                    total_capacity_meals=120,
                    current_capacity_meals=120,
                    verified=False,
                )
            )
        await db.commit()
        user = await _load_user_with_orgs(db, user.id)
        await _record_audit(
            db,
            user,
            "oauth_registered",
            "user",
            user.id,
            f"OAuth ({provider}) sandbox onboarding for {org_title}",
        )

    token = create_access_token(
        {"sub": user.id, "role": user.role.value, "provider": provider}
    )
    return TokenResponse(
        access_token=token,
        auth_mode="oauth_sandbox",
        user=_build_session_out(user),
    )


@router.post("/otp/send")
async def send_otp(payload: OtpSendRequest):
    if payload.role == UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin login requires password authentication.",
        )
    phone = payload.phone.strip()
    if len(phone) < 7:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please enter a valid mobile number.",
        )

    code = f"{secrets.randbelow(900000) + 100000}"
    _OTP_STORE[phone] = {
        "code": code,
        "expires_at": time.time() + 300,
        "attempts": 0,
        "role": payload.role,
    }
    response = {
        "sent": True,
        "phone": phone,
        "expires_in_seconds": 300,
        "delivery_mode": "sandbox_preview" if settings.DEBUG else "sms",
    }
    if settings.DEBUG:
        response["sandbox_code"] = code
    return response


@router.post("/otp/verify", response_model=TokenResponse)
async def verify_otp(payload: OtpVerifyRequest, db: AsyncSession = Depends(get_db)):
    if payload.role == UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access is blocked via phone OTP.",
        )
    phone = payload.phone.strip()
    record = _OTP_STORE.get(phone)
    if not record or time.time() > record["expires_at"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP expired or not requested. Please request a new code.",
        )

    record["attempts"] += 1
    if record["attempts"] > 5:
        _OTP_STORE.pop(phone, None)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many invalid OTP attempts. Request a new code.",
        )

    if payload.code.strip() != record["code"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid 6-digit verification code.",
        )

    _OTP_STORE.pop(phone, None)
    digits = "".join(ch for ch in phone if ch.isdigit()) or "0000"
    pseudo_email = f"phone_{digits}@reserve.local"

    stmt = (
        select(User)
        .options(selectinload(User.donor), selectinload(User.ngo))
        .where(User.email == pseudo_email)
    )
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user:
        org_title = payload.organization_name or f"Verified Kitchen {digits[-4:]}"
        user = User(
            email=pseudo_email,
            full_name=org_title,
            hashed_password=get_password_hash(secrets.token_urlsafe(24)),
            role=payload.role,
            auth_provider="phone_otp",
            is_active=True,
        )
        db.add(user)
        await db.flush()
        if payload.role == UserRole.DONOR:
            db.add(
                Donor(
                    user_id=user.id,
                    name=org_title,
                    donor_type="restaurant",
                    address="Sector 18, Civic Hub",
                    latitude=28.5700,
                    longitude=77.3200,
                    contact_phone=phone,
                    verified=True,
                )
            )
        else:
            db.add(
                NGO(
                    user_id=user.id,
                    name=org_title,
                    registration_number=f"NGO-{digits[-4:]}",
                    address="Community Sector 12",
                    latitude=28.5750,
                    longitude=77.3250,
                    contact_phone=phone,
                    total_capacity_meals=120,
                    current_capacity_meals=120,
                    verified=False,
                )
            )
        await db.commit()
        user = await _load_user_with_orgs(db, user.id)

    token = create_access_token({"sub": user.id, "role": user.role.value, "provider": "phone_otp"})
    return TokenResponse(
        access_token=token,
        auth_mode="otp_sandbox",
        user=_build_session_out(user),
    )


@router.post("/password-reset")
async def request_password_reset(payload: dict):
    email = str(payload.get("email", "")).strip().lower()
    if "@" not in email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please enter a valid email address.",
        )
    return {
        "accepted": True,
        "message": f"If an account exists for {email}, password recovery instructions have been queued.",
    }


@router.get("/me", response_model=UserSessionOut)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return _build_session_out(current_user)
