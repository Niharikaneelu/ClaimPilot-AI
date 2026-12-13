from decimal import Decimal
from contextlib import suppress
from redis.exceptions import RedisError

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.core.auth import require_roles
from backend.app.models.user import User
from backend.app.core.database import get_db
from backend.app.core.redis_client import redis_client
from backend.app.models.claim import Claim
from backend.app.models.policy import Policy
from backend.app.models.decision import ClaimDecision
from backend.app.models.audit import AuditLog
from backend.app.schemas.review import ReviewRequest
from backend.app.services.analysis_history import get_latest_analysis

router = APIRouter(
    prefix="/api/claims",
    tags=["Human Review"]
)

STATUS_MAP = {
    "APPROVE": "APPROVED",
    "REJECT": "REJECTED",
    "REQUEST_INFORMATION": "INFORMATION_REQUIRED",
    "ESCALATE": "ESCALATED"
}

FINAL_STATUSES = {
    "APPROVED",
    "REJECTED",
    "SETTLED"
}


@router.post("/{claim_id}/review")
def review_claim(
    claim_id: str,
    payload: ReviewRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("OFFICER"))
):

    lock = redis_client.lock(
        f"claim:lock:{claim_id}",
        timeout=120,
        blocking_timeout=5
    )

    if not lock.acquire():
        raise HTTPException(
            409,
            "Claim is currently being processed"
        )

    try:

        claim = db.query(Claim).filter(
            Claim.id == claim_id
        ).with_for_update().first()

        if not claim:
            raise HTTPException(404, "Claim not found")

        if claim.status in FINAL_STATUSES:
            raise HTTPException(
                409,
                "Claim has already been finalized"
            )

        if claim.status not in [
            "PENDING_REVIEW",
            "INFORMATION_REQUIRED",
            "ESCALATED"
        ]:
            raise HTTPException(
                409,
                "Claim is not ready for review"
            )

        analysis = get_latest_analysis(claim_id)

        if not analysis:
            raise HTTPException(
                409,
                "AI analysis is not available"
            )

        if (
            payload.analysis_version
            != analysis["analysis_version"]
        ):
            raise HTTPException(
                409,
                "Analysis has changed. Refresh the review."
            )

        if payload.decision == "APPROVE":

            policy = db.get(
                Policy,
                claim.policy_number
            )

            if not policy:
                raise HTTPException(
                    400,
                    "Policy record not found"
                )

            max_amount = max(
                Decimal("0"),
                min(
                    claim.claim_amount,
                    policy.coverage_limit
                ) - policy.deductible
            )

            if payload.approved_amount > max_amount:
                raise HTTPException(
                    400,
                    "Approved amount exceeds demo policy limit"
                )

        previous_status = claim.status
        new_status = STATUS_MAP[payload.decision]

        decision = ClaimDecision(
            claim_id=claim_id,
            reviewer_id=user.id,
            decision=payload.decision,
            reason=payload.reason,
            approved_amount=payload.approved_amount,
            ai_recommendation=analysis.get("recommendation"),
            analysis_version=payload.analysis_version,
            previous_status=previous_status,
            new_status=new_status
        )

        audit = AuditLog(
            claim_id=claim_id,
            actor_id=user.id,
            actor_type="INSURANCE_OFFICER",
            action="CLAIM_" + payload.decision,
            details={
                "previous_status": previous_status,
                "new_status": new_status,
                "reason": payload.reason,
                "analysis_version": payload.analysis_version,
                "approved_amount": (
                    str(payload.approved_amount)
                    if payload.approved_amount is not None
                    else None
                )
            }
        )

        claim.status = new_status

        db.add(decision)
        db.add(audit)

        if not lock.owned():
            raise HTTPException(409, "Review lease expired. Refresh the claim.")
        db.commit()
        db.refresh(decision)

        with suppress(RedisError):
            redis_client.delete(f"claim:progress:{claim_id}")

        return {
            "decision_id": decision.id,
            "claim_id": claim_id,
            "decision": decision.decision,
            "status": new_status,
            "approved_amount": decision.approved_amount,
            "analysis_version": decision.analysis_version,
            "reviewer_id": decision.reviewer_id,
            "reason": decision.reason
        }

    except Exception:
        db.rollback()
        raise

    finally:
        with suppress(RedisError):
            if lock.owned():
                lock.release()


@router.get("/{claim_id}/decisions")
def get_decisions(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("OFFICER", "ADMIN"))
):
    if not db.get(Claim, claim_id):
        raise HTTPException(404, "Claim not found")

    return db.query(ClaimDecision).filter(
        ClaimDecision.claim_id == claim_id
    ).order_by(
        ClaimDecision.created_at.desc()
    ).all()


@router.get("/{claim_id}/audit")
def get_audit(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("OFFICER", "ADMIN"))
):
    if not db.get(Claim, claim_id):
        raise HTTPException(404, "Claim not found")

    return db.query(AuditLog).filter(
        AuditLog.claim_id == claim_id
    ).order_by(
        AuditLog.created_at.desc()
    ).all()