from decimal import Decimal, InvalidOperation

from backend.app.services.mongo_repository import (
    get_claim_extractions
)
from backend.app.workflows.state import ClaimState


def evidence_agent(state: ClaimState) -> dict:

    claim = state["claim_data"]

    documents = get_claim_extractions(
        state["claim_id"]
    )

    discrepancies = []
    observations = []
    evidence_items = []
    estimate_amounts = []

    claimed_amount = Decimal(
        str(claim["claim_amount"])
    )

    for document in documents:

        data = document.get("extracted_data", {})

        document_type = str(
            data.get("document_type") or "Unknown"
        )

        amount = data.get("mentioned_amount")

        evidence_items.append({
            "document_id": document["document_id"],
            "filename": document["filename"],
            "document_type": document_type,
            "reference_number": data.get(
                "reference_number"
            ),
            "issuer": data.get("issuer"),
            "document_date": data.get("document_date"),
            "amount": amount,
            "currency": data.get("currency"),
            "verification_status": "AI_EXTRACTED"
        })

        observations.extend(
            data.get("observations") or []
        )

        if data.get("uncertainties"):
            observations.append(
                "Some document details require manual verification"
            )

        normalized_type = document_type.lower()

        if (
            "repair" in normalized_type
            and "estimate" in normalized_type
            and amount is not None
            and str(data.get("currency")).upper() == "INR"
        ):
            try:
                value = Decimal(str(amount))

                if value.is_finite() and value > 0:
                    estimate_amounts.append(value)

            except (InvalidOperation, ValueError):
                observations.append(
                    "Invalid extracted document amount"
                )

    reference_amount = None
    difference = None
    difference_percentage = None

    if len(estimate_amounts) == 1:

        reference_amount = estimate_amounts[0]

        difference = claimed_amount - reference_amount

        difference_percentage = round(
            float(abs(difference) / claimed_amount * 100),
            2
        ) if claimed_amount > 0 else None

        if difference != 0:
            discrepancies.append({
                "type": "AMOUNT_MISMATCH",
                "claimed_amount": float(claimed_amount),
                "document_amount": float(reference_amount),
                "difference": float(difference),
                "difference_percentage": difference_percentage,
                "message": (
                    "Submitted claim amount differs from "
                    "the extracted repair estimate. "
                    "Additional expenses or revised estimates "
                    "may explain the difference."
                )
            })

    elif len(estimate_amounts) > 1:

        observations.append(
            "Multiple repair estimates found. "
            "Identify the current applicable estimate "
            "before calculating reimbursement."
        )

    if not documents:
        observations.append(
            "No analyzed supporting documents available"
        )

    return {
        "documents": documents,
        "evidence_result": {
            "document_count": len(documents),
            "evidence_items": evidence_items,
            "claimed_amount": float(claimed_amount),
            "reference_amount": (
                float(reference_amount)
                if reference_amount is not None else None
            ),
            "difference": (
                float(difference)
                if difference is not None else None
            ),
            "difference_percentage": difference_percentage,
            "discrepancies": discrepancies,
            "observations": list(dict.fromkeys(observations)),
            "requires_manual_verification": True
        }
    }
