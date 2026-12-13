from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.services.processing_time_service import (
    estimate_processing_time
)
from backend.app.core.database import get_db
from backend.app.core.auth import get_current_user
from backend.app.core.permissions import check_claim_access
from backend.app.models.claim import Claim
from backend.app.models.user import User
from backend.app.schemas.advisor import AdviceScenario
from backend.app.services.analysis_history import get_latest_analysis
from backend.app.services.advisor_service import generate_advanced_advice

router = APIRouter(
    prefix="/api/claims",
    tags=["Advanced Advisor"]
)


@router.post("/{claim_id}/benefit-simulator")
def benefit_simulator(
    claim_id: str,
    payload: AdviceScenario,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    claim = check_claim_access(
        db.get(Claim, claim_id),
        user
    )

    analysis = get_latest_analysis(claim_id)

    if not analysis:
        raise HTTPException(
            404,
            "Claim analysis is not available"
        )

    evidence_complete = None

    if (
        analysis.get("missing_information")
        or analysis.get("policy_result", {}).get("pending_checks")
    ):
        evidence_complete = False

    processing = estimate_processing_time(
        claim.claim_type,
        claim.claim_amount,
        evidence_complete
    )

    scenario = payload

    if (
        payload.use_demo_processing_estimate
        and payload.transport_days is None
        and processing.get("status") == "ESTIMATED"
    ):
        scenario = payload.model_copy(
            update={
                "transport_days": processing["estimated_days"]
            }
        )

    return {
        "claim_id": claim.id,
        "analysis_version": analysis["analysis_version"],
        **generate_advanced_advice(analysis, scenario),
        "processing_estimate": processing,
        "transport_duration_source": (
            "SYNTHETIC_PROCESSING_SCENARIO"
            if payload.transport_days is None
            and scenario.transport_days is not None
            else "CUSTOMER_INPUT"
            if payload.transport_days is not None
            else "NOT_PROVIDED"
        )
    }
@router.get("/{claim_id}/processing-estimate")
def processing_estimate(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    claim = check_claim_access(
        db.get(Claim, claim_id),
        user
    )

    analysis = get_latest_analysis(claim_id)

    if not analysis:
        raise HTTPException(
            404,
            "Claim analysis is not available"
        )

    evidence_complete = None

    if (
        analysis.get("missing_information")
        or analysis.get("policy_result", {}).get(
            "pending_checks"
        )
    ):
        evidence_complete = False

    return {
        "claim_id": claim_id,
        **estimate_processing_time(
            claim.claim_type,
            claim.claim_amount,
            evidence_complete
        )
    }