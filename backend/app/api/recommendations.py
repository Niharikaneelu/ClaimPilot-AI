from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.auth import get_current_user, require_roles
from backend.app.core.permissions import check_claim_access
from backend.app.models.claim import Claim
from backend.app.models.user import User
from backend.app.services.analysis_history import get_latest_analysis

router = APIRouter(
    prefix="/api/claims",
    tags=["Recommendations"]
)


@router.get("/{claim_id}/policyholder-recommendation")
def policyholder_report(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    claim = check_claim_access(
        db.get(Claim, claim_id), user
    )

    analysis = get_latest_analysis(claim_id)

    if not analysis:
        raise HTTPException(404, "Recommendation not available")

    return {
        "claim_id": claim_id,
        "status": claim.status,
        "analysis_version": analysis["analysis_version"],
        "recommendation": analysis.get(
            "policyholder_recommendation", {}
        )
    }


@router.get("/{claim_id}/officer-report")
def officer_report(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("OFFICER", "ADMIN"))
):

    claim = check_claim_access(
        db.get(Claim, claim_id), user
    )

    analysis = get_latest_analysis(claim_id)

    if not analysis:
        raise HTTPException(404, "Officer report not available")

    return {
        "claim_id": claim_id,
        "status": claim.status,
        "analysis_version": analysis["analysis_version"],
        "report": analysis.get("officer_report", {})
    }
