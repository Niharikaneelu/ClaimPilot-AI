import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.auth import get_current_user, require_roles
from backend.app.core.permissions import check_claim_access
from backend.app.models.user import User
from backend.app.models.claim import Claim
from backend.app.models.policy import Policy
from backend.app.schemas.claim import ClaimCreate, ClaimResponse
from backend.app.services.kafka_producer import publish_claim_event

router = APIRouter(prefix="/api/claims", tags=["Claims"])
logger = logging.getLogger(__name__)


@router.post("", response_model=ClaimResponse, status_code=201)
def create_claim(
    payload: ClaimCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("POLICYHOLDER"))
):

    policy = db.get(Policy, payload.policy_number)

    if not policy or policy.owner_id != user.id:
        raise HTTPException(404, "Policy not found")

    if not policy.is_active:
        raise HTTPException(409, "Policy is inactive")

    claim_data = payload.model_dump()
    claim_data["claimant_name"] = user.full_name

    claim = Claim(
        **claim_data,
        owner_id=user.id,
        status="SUBMITTED"
    )

    db.add(claim)
    db.commit()
    db.refresh(claim)

    try:
        publish_claim_event(claim.id)

    except Exception:
        logger.exception("Failed to publish claim event")
        claim.status = "DISPATCH_PENDING"
        db.commit()
        db.refresh(claim)

    return claim


@router.get("", response_model=list[ClaimResponse])
def get_claims(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    query = db.query(Claim)

    if user.role == "POLICYHOLDER":
        query = query.filter(Claim.owner_id == user.id)

    elif user.role not in {"OFFICER", "ADMIN"}:
        raise HTTPException(403, "Insufficient permissions")

    return query.order_by(
        Claim.created_at.desc()
    ).all()


@router.get("/{claim_id}", response_model=ClaimResponse)
def get_claim(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    claim = db.get(Claim, claim_id)

    return check_claim_access(claim, user)
