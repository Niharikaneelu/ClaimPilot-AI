from backend.app.workflows.state import ClaimState
from backend.app.services.evidence_checklist import build_evidence_checklist

def officer_assistant(state: ClaimState) -> dict:

    claim = state.get("claim_data", {})
    policy = state.get("policy_result", {})
    evidence = state.get("evidence_result", {})
    fraud = state.get("fraud_result", {})
    evidence_checklist = build_evidence_checklist(
        policy.get("required_documents", []),
        evidence.get("evidence_items", [])
    )
    checklist = []

    checklist.append({
        "check": "Policy record lookup",
        "status": (
            "PASSED"
            if policy.get("policy_found")
            else "REVIEW_REQUIRED"
        )
    })

    checklist.append({
        "check": "Claimant identity",
        "status": "MANUAL_VERIFICATION_REQUIRED"
    })

    checklist.append({
        "check": "Incident date",
        "status": (
            "DATE_AVAILABLE"
            if state.get(
                "extracted_information", {}
            ).get("incident_date")
            else "MISSING"
        )
    })

    checklist.append({
        "check": "Supporting documents",
        "status": (
            "DOCUMENTS_AVAILABLE"
            if evidence.get("document_count", 0)
            else "MISSING"
        )
    })

    checklist.append({
        "check": "Amount consistency",
        "status": (
            "CLARIFICATION_REQUIRED"
            if evidence.get("discrepancies")
            else "NO_DISCREPANCY_DETECTED"
        )
    })

    checklist.append({
        "check": "Document authenticity",
        "status": "MANUAL_VERIFICATION_REQUIRED"
    })

    risk = fraud.get("risk_level", "UNKNOWN")

    if risk == "HIGH":
        queue = "SPECIAL_INVESTIGATION_REVIEW"

    elif risk == "MEDIUM":
        queue = "ENHANCED_REVIEW"

    elif policy.get("issues"):
        queue = "POLICY_REVIEW"

    elif evidence.get("discrepancies"):
        queue = "EVIDENCE_REVIEW"

    else:
        queue = "STANDARD_REVIEW"

    actions = list(dict.fromkeys(
        policy.get("issues", [])
        + policy.get("pending_checks", [])
        + fraud.get("indicators", [])
        + state.get("reasoning", [])
    ))

    actions.append(
        "Verify supporting document authenticity."
    )

    return {
        "officer_report": {
            "review_queue": queue,
            "claim_type": claim.get("claim_type"),
            "submitted_amount": policy.get("submitted_amount"),
            "estimated_payable": policy.get("estimated_payable"),
            "risk_level": risk,
            "risk_score": fraud.get("risk_score"),
            "recommendation": state.get("recommendation"),
            "document_count": evidence.get("document_count", 0),
            "evidence_items": evidence.get("evidence_items", []),
            "discrepancies": evidence.get("discrepancies", []),
            "evidence_checklist": evidence_checklist,
            "required_documents": policy.get(
                "required_documents", []
            ),
            "checklist": checklist,
            "recommended_actions": actions,
            "policy_intelligence": state.get(
                "policy_intelligence", {}
            ),
            "human_decision_required": True
        }
    }
