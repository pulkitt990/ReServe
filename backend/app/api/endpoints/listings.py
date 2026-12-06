from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import require_roles
from app.models.entities import AuditLog, ListingStatus, User, UserRole
from app.schemas.domain import ListingCreate, ListingOut, ListingStatusUpdate
from app.services.listing_service import ListingService, listing_to_out

router = APIRouter()


@router.get("/", response_model=List[ListingOut])
async def list_surplus_listings(
    status_filter: Optional[ListingStatus] = Query(None, description="Filter by listing status"),
    donor_id: Optional[str] = Query(None, description="Filter by specific donor ID"),
    limit: int = Query(50, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    return await ListingService.get_listings(db, status_filter, donor_id, limit, offset)


@router.get("/{listing_id}", response_model=ListingOut)
async def get_listing(
    listing_id: str,
    db: AsyncSession = Depends(get_db),
):
    listing = await ListingService.get_listing_by_id(db, listing_id)
    return listing_to_out(listing)


@router.post("/", response_model=ListingOut, status_code=status.HTTP_201_CREATED)
async def create_listing(
    listing_in: ListingCreate,
    current_user: User = Depends(require_roles(UserRole.DONOR, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    # Donors can only post on behalf of their own Donor organization
    if current_user.role == UserRole.DONOR:
        if not current_user.donor:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Authenticated donor user does not have an associated Donor profile.",
            )
        target_donor_id = current_user.donor.id
    else:
        if not listing_in.donor_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admin must supply donor_id when creating a listing.",
            )
        target_donor_id = listing_in.donor_id

    created = await ListingService.create_listing(db, listing_in, target_donor_id)
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            actor_email=current_user.email,
            actor_role=current_user.role.value,
            action="listing_created",
            target_type="listing",
            target_id=created.id,
            detail=f"Posted {created.quantity_meals} meals ({created.title}).",
        )
    )
    await db.commit()
    return created


@router.patch("/{listing_id}/status", response_model=ListingOut)
async def update_listing_status(
    listing_id: str,
    status_in: ListingStatusUpdate,
    current_user: User = Depends(require_roles(UserRole.DONOR, UserRole.NGO, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    updated = await ListingService.update_status(
        db,
        listing_id,
        status_in.status,
        handover_code=status_in.handover_code,
        pickup_notes=status_in.pickup_notes,
    )
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            actor_email=current_user.email,
            actor_role=current_user.role.value,
            action="listing_status_updated",
            target_type="listing",
            target_id=listing_id,
            detail=f"Changed listing '{updated.title}' status to {status_in.status.value}.",
        )
    )
    await db.commit()
    return updated
