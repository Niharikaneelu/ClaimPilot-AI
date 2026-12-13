import logging
from uuid import uuid4

from backend.app.core.database import SessionLocal
from backend.app.core.redis_client import redis_client
from backend.app.models.claim import Claim
from backend.app.models.analysis import ClaimAnalysis
from backend.app.workflows.claim_workflow import claim_workflow
from backend.app.services.analysis_history import save_analysis_history
from backend.app.services.progress_service import set_claim_progress

logger = logging.getLogger(__name__)

FINAL_STATUSES = {"APPROVED", "REJECTED", "SETTLED"}


def process_claim(claim_id: str, force: bool = False):

    lock = redis_client.lock(
        f"claim:lock:{claim_id}",
        timeout=600,
        blocking_timeout=15
    )

    if not lock.acquire():
        raise RuntimeError("Claim is already being processed")

    try:
        with SessionLocal() as db:

            claim = db.get(Claim, claim_id)

            if not claim:
                raise ValueError("Claim not found")

            if claim.status in FINAL_STATUSES:
                return {
                    "claim_id": claim_id,
                    "status": "FINALIZED"
                }

            existing = db.get(ClaimAnalysis, claim_id)

            if existing and not force:
                return {
                    "claim_id": claim_id,
                    "status": "ALREADY_PROCESSED",
                    "recommendation": existing.recommendation
                }

            state = {
                "claim_id": claim.id,
                "claim_data": {
                    "policy_number": claim.policy_number,
                    "claimant_name": claim.claimant_name,
                    "claim_type": claim.claim_type,
                    "claim_amount": str(claim.claim_amount),
                    "description": claim.description
                }
            }

            claim.status = "PROCESSING"
            db.commit()

        set_claim_progress(
            claim_id, "AGENT_WORKFLOW", "PROCESSING"
        )

        result = claim_workflow.invoke(state)

        set_claim_progress(
            claim_id, "SAVING_ANALYSIS", "PROCESSING"
        )

        version = save_analysis_history(claim_id, result)

        with SessionLocal() as db:

            analysis = ClaimAnalysis(
                claim_id=claim_id,
                extracted_information=result.get(
                    "extracted_information", {}
                ),
                policy_result=result.get("policy_result", {}),
                fraud_result=result.get("fraud_result", {}),
                missing_information=result.get(
                    "missing_information", []
                ),
                reasoning=result.get("reasoning", []),
                errors=result.get("errors", []),
                risk_score=result.get("risk_score"),
                recommendation=result.get(
                    "recommendation", "MANUAL_REVIEW"
                ),
                requires_human_review=True
            )

            claim = db.get(Claim, claim_id)

            claim.status = "PENDING_REVIEW"

            db.merge(analysis)
            db.commit()

        set_claim_progress(
            claim_id, "COMPLETED", "PENDING_REVIEW"
        )

        return {
            "claim_id": claim_id,
            "status": "PENDING_REVIEW",
            "analysis_version": version,
            "recommendation": result.get("recommendation"),
            "risk_score": result.get("risk_score")
        }

    except Exception:

        with SessionLocal() as db:
            claim = db.get(Claim, claim_id)

            if claim and claim.status == "PROCESSING":
                claim.status = "PROCESSING_FAILED"
                db.commit()

        try:
            set_claim_progress(
                claim_id, "FAILED", "PROCESSING_FAILED"
            )
        except Exception:
            logger.exception("Progress update failed")

        raise

    finally:
        try:
            lock.release()
        except Exception:
            logger.exception("Processing lock release failed")
