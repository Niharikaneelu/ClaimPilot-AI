from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.auth import get_current_user, require_roles
from backend.app.core.permissions import check_claim_access
from backend.app.models.claim import Claim
from backend.app.models.user import User
from backend.app.services.kafka_producer import publish_claim_event
from backend.app.services.analysis_history import (
    get_analysis_history,
    get_latest_analysis
)
from backend.app.services.progress_service import get_claim_progress

router = APIRouter(
    prefix="/api/claims",
    tags=["Reassessment"]
)


@router.post("/{claim_id}/reassess", status_code=202)
def reassess_claim(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("OFFICER", "ADMIN"))
):

    claim = check_claim_access(
        db.get(Claim, claim_id), user
    )

    if claim.status in {"APPROVED", "REJECTED", "SETTLED"}:
        raise HTTPException(409, "Claim already finalized")

    try:

        event_id = publish_claim_event(db,
            claim_id,
            "CLAIM_REASSESSMENT_REQUESTED"
        )
        db.commit()

    except Exception:
        raise HTTPException(503, "Could not queue reassessment")

    return {
        "claim_id": claim_id,
        "event_id": event_id,
        "status": "REASSESSMENT_QUEUED"
    }


@router.get("/{claim_id}/history")
def analysis_history(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("OFFICER", "ADMIN"))
):

    check_claim_access(db.get(Claim, claim_id), user)

    return get_analysis_history(claim_id)


@router.get("/{claim_id}/latest-analysis")
def latest_analysis(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("OFFICER", "ADMIN"))
):

    check_claim_access(db.get(Claim, claim_id), user)

    result = get_latest_analysis(claim_id)

    if not result:
        raise HTTPException(404, "Analysis not available")

    return result


@router.get("/{claim_id}/progress")
def claim_progress(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    claim = check_claim_access(
        db.get(Claim, claim_id), user
    )

    if user.role == "POLICYHOLDER":
        return {
            "claim_id": claim_id,
            "status": claim.status
        }

    progress = get_claim_progress(claim_id)
    if progress and progress.get("status")==claim.status:
        return progress
    return {
        "claim_id": claim_id,
        "status": claim.status
    }
