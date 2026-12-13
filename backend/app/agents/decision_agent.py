from backend.app.workflows.state import ClaimState


def decision_agent(state: ClaimState) -> dict:

    policy = state.get("policy_result", {})
    fraud = state.get("fraud_result", {})
    evidence = state.get("evidence_result", {})

    missing = state.get("missing_information", [])
    errors = state.get("errors", [])

    reasons = []

    if errors:

        recommendation = "MANUAL_REVIEW"
        reasons.extend(errors)

    elif policy.get("issues"):

        recommendation = "POLICY_REVIEW"
        reasons.extend(policy["issues"])

    elif fraud.get("risk_level") in ["HIGH", "MEDIUM"]:

        recommendation = "FRAUD_REVIEW"
        reasons.extend(fraud.get("indicators", []))

    elif evidence.get("discrepancies"):

        recommendation = "EVIDENCE_CLARIFICATION"

        reasons.extend(
            item["message"]
            for item in evidence["discrepancies"]
        )

    elif missing or policy.get("pending_checks"):

        recommendation = "REQUEST_INFORMATION"

        reasons.extend(missing)

    elif policy.get("verified"):

        recommendation = "RECOMMEND_APPROVAL"

        reasons.append(
            "Policy checks passed and no major risk indicators found"
        )

    else:

        recommendation = "MANUAL_REVIEW"

        reasons.append(
            "Insufficient verified evidence"
        )

    reasons.extend(policy.get("pending_checks", []))

    return {
        "recommendation": recommendation,
        "reasoning": list(dict.fromkeys(reasons)),
        "requires_human_review": True
    }
