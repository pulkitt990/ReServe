from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db
from app.core.security import require_roles
from app.models.entities import AuditLog, Listing, ListingStatus, NGO, User, UserRole
from app.schemas.domain import AllocationOut
from app.services.allocation_engine import allocate_single
from app.services.allocation_service import (
    _listing_to_snapshot,
    _ngo_to_snapshot,
    execute_allocation,
)
from app.services.listing_service import calculate_minutes_to_expiry

router = APIRouter()


@router.get("/preview/{listing_id}")
async def preview_allocation(
    listing_id: str,
    db: AsyncSession = Depends(get_db),
):
    res_l = await db.execute(select(Listing).where(Listing.id == listing_id))
    listing = res_l.scalar_one_or_none()
    if not listing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Listing {listing_id} not found",
        )

    res_ngos = await db.execute(select(NGO))
    ngos = res_ngos.scalars().all()
    mins = calculate_minutes_to_expiry(listing.expiry_time)
    decision = allocate_single(
        _listing_to_snapshot(listing, mins),
        [_ngo_to_snapshot(n) for n in ngos],
    )
    return {
        "listing_id": listing.id,
        "winner_ngo_id": decision.winner_ngo_id,
        "evidence": decision.evidence,
    }


@router.post("/allocate/{listing_id}")
async def allocate_listing(
    listing_id: str,
    current_user: User = Depends(require_roles(UserRole.DONOR, UserRole.NGO, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    res_l = await db.execute(select(Listing).where(Listing.id == listing_id))
    listing = res_l.scalar_one_or_none()
    if not listing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Listing {listing_id} not found",
        )

    if listing.status != ListingStatus.OPEN:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Listing is already in state '{listing.status.value}' and cannot be re-allocated.",
        )

    mins = calculate_minutes_to_expiry(listing.expiry_time)
    allocation = await execute_allocation(db, listing_id, mins)
    if not allocation:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No eligible verified NGO could satisfy capacity and expiry transit safety constraints.",
        )

    res_ngo = await db.execute(select(NGO).where(NGO.id == allocation.ngo_id))
    ngo = res_ngo.scalar_one_or_none()

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            actor_email=current_user.email,
            actor_role=current_user.role.value,
            action="listing_allocated",
            target_type="allocation",
            target_id=allocation.id,
            detail=f"Matched listing {listing_id} to {ngo.name if ngo else allocation.ngo_id}.",
        )
    )
    await db.commit()

    alloc_out = AllocationOut(
        id=allocation.id,
        listing_id=allocation.listing_id,
        ngo_id=allocation.ngo_id,
        allocated_at=allocation.allocated_at,
        picked_up_at=allocation.picked_up_at,
        status=allocation.status,
        evidence_json=allocation.evidence_json,
        explanation_text=allocation.explanation_text,
        model_version=allocation.model_version,
        ngo_name=ngo.name if ngo else None,
    )
    return {"allocation": alloc_out}
