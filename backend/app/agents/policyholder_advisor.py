from decimal import Decimal

from backend.app.workflows.state import ClaimState
from backend.app.services.evidence_checklist import build_evidence_checklist

def money(value):
    return Decimal(str(value or 0))


def policyholder_advisor(state: ClaimState) -> dict:

    claim = state.get("claim_data", {})
    policy = state.get("policy_result", {})
    evidence = state.get("evidence_result", {})

    submitted = money(claim.get("claim_amount"))
    estimated = policy.get("estimated_payable")
    reference = evidence.get("reference_amount")
    evidence_checklist = build_evidence_checklist(
        policy.get("required_documents", []),
        evidence.get("evidence_items", [])
    )
    repair_cost = (
        money(reference)
        if reference is not None
        else submitted
    )

    actions = []
    considerations = []

    if estimated is None or policy.get("issues"):

        category = "COVERAGE_REVIEW_REQUIRED"
        payable = None
        out_of_pocket = None

        actions.append(
            "Contact the insurer to confirm policy eligibility."
        )

    else:

        payable = money(estimated)

        out_of_pocket = max(
            Decimal("0"),
            repair_cost - payable
        )

        if payable == 0:

            category = "NO_ESTIMATED_REIMBURSEMENT"

            actions.append(
                "Compare self-funded repair with the claim process."
            )

        elif payable <= Decimal("5000"):

            category = "LOW_POTENTIAL_BENEFIT"

            actions.append(
                "Compare the small potential reimbursement "
                "with claim-related expenses and inconvenience."
            )

        else:

            category = "CLAIM_BENEFIT_POTENTIALLY_SIGNIFICANT"

            actions.append(
                "Continue gathering evidence and coordinate "
                "inspection and repair authorization with the insurer."
            )

    if evidence.get("discrepancies"):

        actions.append(
            "Provide clarification for differences between "
            "the submitted claim and document estimates."
        )

    if not state.get(
        "extracted_information", {}
    ).get("incident_date"):

        actions.append("Provide the incident date.")

    if policy.get("required_documents"):

        actions.append(
            "Confirm that all policy-required documents "
            "have been submitted."
        )

    if claim.get("claim_type", "").upper() == "MOTOR":

        considerations.extend([
            "Check possible no-claim bonus implications.",
            "Confirm inspection requirements before repairs.",
            "Compare temporary transportation options if needed."
        ])

    return {
        "policyholder_recommendation": {
            "category": category,
            "submitted_amount": float(submitted),
            "estimated_repair_cost": float(repair_cost),
            "potential_reimbursement": (
                float(payable)
                if payable is not None else None
            ),
            "estimated_out_of_pocket": (
                float(out_of_pocket)
                if out_of_pocket is not None else None
            ),
            "recommended_actions": actions,
            "document_checklist": evidence_checklist,
            "considerations": considerations,
            "estimated_processing_days": None,
            "processing_time_note": (
                "Reliable processing-time data is not yet available."
            ),
            "benefit_threshold_is_demo": True,
            "policy_guidance": state.get(
                "policy_intelligence", {}
            ).get("findings", []),
            "disclaimer": (
                "This is a provisional estimate, not a "
                "guarantee of payment or a final insurer decision."
            )
        }
    }
