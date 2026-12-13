from decimal import Decimal

from backend.app.core.database import SessionLocal
from backend.app.models.claim import Claim
from backend.app.models.document import ClaimDocument
from backend.app.workflows.state import ClaimState


def fraud_agent(state: ClaimState) -> dict:

    claim = state["claim_data"]
    policy = state.get("policy_result", {})
    evidence = state.get("evidence_result", {})

    risk_score = 0.0
    indicators = []
    observations = []

    amount = Decimal(str(claim["claim_amount"]))

    coverage = Decimal(
        str(policy.get("coverage_limit", 0))
    )

    if coverage > 0 and amount > coverage:
        risk_score += 0.25
        indicators.append(
            "Claim amount exceeds policy limit"
        )

    with SessionLocal() as db:

        duplicates = db.query(Claim).filter(
            Claim.policy_number == claim["policy_number"],
            Claim.claim_amount == amount,
            Claim.description == claim["description"],
            Claim.id != state["claim_id"]
        ).count()

        if duplicates:
            risk_score += 0.50
            indicators.append(
                "Possible duplicate claim"
            )

        documents = db.query(ClaimDocument).filter(
            ClaimDocument.claim_id == state["claim_id"]
        ).all()

        reused_documents = []

        for document in documents:

            matches = db.query(ClaimDocument).filter(
                ClaimDocument.sha256 == document.sha256,
                ClaimDocument.claim_id != state["claim_id"]
            ).count()

            if matches:
                reused_documents.append(document.id)

        if reused_documents:
            risk_score += 0.30
            indicators.append(
                "Identical document found in another claim"
            )

    for discrepancy in evidence.get("discrepancies", []):

        if discrepancy["type"] == "AMOUNT_MISMATCH":
            observations.append(
                "Claim and repair estimate amounts differ. "
                "Clarification is required."
            )

    risk_score = round(min(risk_score, 1.0), 2)

    if risk_score >= 0.70:
        risk_level = "HIGH"

    elif risk_score >= 0.30:
        risk_level = "MEDIUM"

    else:
        risk_level = "LOW"

    return {
        "risk_score": risk_score,
        "fraud_result": {
            "risk_level": risk_level,
            "risk_score": risk_score,
            "indicators": indicators,
            "observations": observations,
            "duplicate_matches": duplicates,
            "reused_documents": reused_documents,
            "method": "EXPLAINABLE_RULE_BASED_SCREENING",
            "disclaimer": "Risk indicators are not proof of fraud"
        }
    }
