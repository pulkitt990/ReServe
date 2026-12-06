from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func

from app.core.database import get_db
from app.core.security import require_roles
from app.models.entities import (
    AuditLog,
    Donor,
    Listing,
    ListingStatus,
    NGO,
    User,
    UserRole,
)
from app.schemas.domain import AuditLogOut

router = APIRouter()


class PartnerDecisionRequest(BaseModel):
    decision: str  # "approved" | "rejected"
    partner_type: Optional[str] = "ngo"
    partner_name: Optional[str] = None


class DisputeStatusRequest(BaseModel):
    status: str  # "open" | "investigating" | "resolved"
    title: Optional[str] = None


@router.get("/stats")
async def get_system_stats(
    _admin: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    res_rescued = await db.execute(
        select(func.sum(Listing.quantity_meals)).where(Listing.status == ListingStatus.PICKED_UP)
    )
    total_food_rescued = res_rescued.scalar() or 0

    res_active = await db.execute(
        select(func.count(Listing.id)).where(Listing.status == ListingStatus.OPEN)
    )
    active_listings = res_active.scalar() or 0

    res_pending_ngos = await db.execute(
        select(func.count(NGO.id)).where(NGO.verified == False)  # noqa: E712
    )
    pending_partners = res_pending_ngos.scalar() or 0

    return {
        "total_food_rescued": total_food_rescued,
        "active_listings": active_listings,
        "pending_partners": pending_partners,
        "system_health": "ok",
    }


@router.get("/partners")
async def list_partners(
    _admin: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    donors_res = await db.execute(select(Donor))
    ngos_res = await db.execute(select(NGO))
    donors = [
        {
            "id": d.id,
            "name": d.name,
            "type": "Donor",
            "category": d.donor_type,
            "address": d.address,
            "verified": d.verified,
            "status": "approved" if d.verified else "pending",
        }
        for d in donors_res.scalars().all()
    ]
    ngos = [
        {
            "id": n.id,
            "name": n.name,
            "type": "NGO",
            "reg": n.registration_number,
            "address": n.address,
            "capacity": n.total_capacity_meals,
            "verified": n.verified,
            "status": "approved" if n.verified else "pending",
        }
        for n in ngos_res.scalars().all()
    ]
    return {"donors": donors, "ngos": ngos}


@router.post("/partners/{partner_id}/decision")
async def decide_partner(
    partner_id: str,
    payload: PartnerDecisionRequest,
    admin: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    decision = payload.decision.lower().strip()
    if decision not in {"approved", "rejected"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Decision must be 'approved' or 'rejected'.",
        )

    approved = decision == "approved"
    updated_name = payload.partner_name or partner_id

    ngo_res = await db.execute(select(NGO).where(NGO.id == partner_id))
    ngo = ngo_res.scalar_one_or_none()
    if ngo:
        ngo.verified = approved
        updated_name = ngo.name
    else:
        donor_res = await db.execute(select(Donor).where(Donor.id == partner_id))
        donor = donor_res.scalar_one_or_none()
        if donor:
            donor.verified = approved
            updated_name = donor.name

    log = AuditLog(
        actor_user_id=admin.id,
        actor_email=admin.email,
        actor_role=admin.role.value,
        action=f"partner_{decision}",
        target_type="partner",
        target_id=partner_id,
        detail=f"Admin {admin.email} marked partner '{updated_name}' as {decision}.",
    )
    db.add(log)
    await db.commit()

    return {
        "partner_id": partner_id,
        "decision": decision,
        "partner_name": updated_name,
    }


@router.post("/disputes/{dispute_id}/status")
async def update_dispute_status(
    dispute_id: str,
    payload: DisputeStatusRequest,
    admin: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    next_status = payload.status.lower().strip()
    if next_status not in {"open", "investigating", "resolved"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Dispute status must be 'open', 'investigating', or 'resolved'.",
        )

    title = payload.title or dispute_id
    log = AuditLog(
        actor_user_id=admin.id,
        actor_email=admin.email,
        actor_role=admin.role.value,
        action="dispute_updated",
        target_type="dispute",
        target_id=dispute_id,
        detail=f"Admin {admin.email} marked dispute '{title}' ({dispute_id}) as {next_status}.",
    )
    db.add(log)
    await db.commit()
    return {"dispute_id": dispute_id, "status": next_status}


@router.get("/audit-logs", response_model=List[AuditLogOut])
async def get_audit_logs(
    limit: int = 25,
    _admin: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(AuditLog).order_by(AuditLog.created_at.desc()).limit(min(limit, 100))
    )
    return res.scalars().all()
