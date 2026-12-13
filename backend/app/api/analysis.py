from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.core.auth import require_roles
from backend.app.models.user import User
from backend.app.core.database import get_db
from backend.app.models.analysis import ClaimAnalysis
from backend.app.models.claim import Claim

router = APIRouter(
    prefix="/api/claims",
    tags=["AI Analysis"]
)


@router.get("/{claim_id}/analysis")
def get_analysis(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("OFFICER", "ADMIN"))
):

    claim = db.get(Claim, claim_id)

    if not claim:
        raise HTTPException(
            status_code=404,
            detail="Claim not found"
        )

    analysis = db.get(ClaimAnalysis, claim_id)

    if not analysis:
        return {
            "claim_id": claim_id,
            "status": claim.status,
            "message": "AI analysis is not available yet"
        }

    return {
        "claim_id": claim_id,
        "status": claim.status,
        "extracted_information": analysis.extracted_information,
        "policy_result": analysis.policy_result,
        "fraud_result": analysis.fraud_result,
        "risk_score": analysis.risk_score,
        "missing_information": analysis.missing_information,
        "recommendation": analysis.recommendation,
        "reasoning": analysis.reasoning,
        "errors": analysis.errors,
        "requires_human_review": analysis.requires_human_review
    }
