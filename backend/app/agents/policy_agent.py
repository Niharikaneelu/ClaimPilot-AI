from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from backend.app.core.database import SessionLocal
from backend.app.models.policy import Policy
from backend.app.workflows.state import ClaimState


def policy_agent(state: ClaimState) -> dict:

    claim = state["claim_data"]
    extracted = state.get("extracted_information", {})
    evidence = state.get("evidence_result", {})

    issues = []
    pending_checks = []

    with SessionLocal() as db:

        policy = db.get(Policy, claim["policy_number"])

        if policy is None:
            return {
                "policy_result": {
                    "verified": False,
                    "policy_found": False,
                    "issues": ["Policy not found"],
                    "pending_checks": []
                }
            }

        if not policy.is_active:
            issues.append("Policy is inactive")

        if claim["claim_type"].upper() != policy.policy_type.upper():
            issues.append("Claim type does not match policy type")

        if claim.get("claimant_name"):
            if (
                claim["claimant_name"].strip().casefold()
                != policy.policyholder_name.strip().casefold()
            ):
                pending_checks.append("Verify claimant identity")
        else:
            pending_checks.append("Claimant identity missing")

        incident_date = extracted.get("incident_date")

        if incident_date:
            try:
                incident = date.fromisoformat(incident_date)

                if not policy.start_date <= incident <= policy.end_date:
                    issues.append("Incident outside policy period")

                if incident > date.today():
                    issues.append("Incident date is in the future")

            except ValueError:
                pending_checks.append("Invalid incident date format")

        else:
            pending_checks.append("Incident date required")

        amount = Decimal(str(claim["claim_amount"]))

        if amount > policy.coverage_limit:
            pending_checks.append("Claim amount exceeds coverage limit")

        # Evidence-based calculation

        reference_amount = evidence.get("reference_amount")

        calculation_amount = amount
        calculation_basis = "SUBMITTED_CLAIM_AMOUNT"

        if reference_amount is not None:

            calculation_amount = min(
                amount,
                Decimal(str(reference_amount))
            )

            calculation_basis = "DOCUMENT_SUPPORTED_ESTIMATE"

        estimated_amount = max(
            Decimal("0"),
            min(calculation_amount, policy.coverage_limit)
            - policy.deductible
        ).quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP
        )

        if evidence.get("discrepancies"):
            pending_checks.append(
                "Clarify differences between claim and document amounts"
            )

        pending_checks.append(
            "Verify actual event coverage and exclusions"
        )

        if policy.required_documents:
            pending_checks.append(
                "Verify required supporting documents"
            )

        return {
            "policy_result": {
                "verified": not issues and not pending_checks,
                "policy_found": True,
                "policy_number": policy.policy_number,
                "coverage_limit": float(policy.coverage_limit),
                "deductible": float(policy.deductible),
                "submitted_amount": float(amount),
                "calculation_basis": calculation_basis,
                "calculation_amount": float(calculation_amount),
                "estimated_payable": float(estimated_amount),
                "required_documents": policy.required_documents,
                "covered_events": policy.covered_events,
                "exclusions": policy.exclusions,
                "issues": issues,
                "pending_checks": pending_checks
            }
        }
