import re


DOCUMENT_KEYWORDS = {
    "REPAIR_ESTIMATE": [
        "repair estimate",
        "repair cost estimate",
        "repair quotation"
    ],
        "DAMAGE_PHOTOGRAPHS": [
        "photograph",
        "photographs",
        "damage photo",
        "damage photos",
        "vehicle damage image",
        "vehicle damage images",
        "photo of damage",
        "photos of damage",
        "photographs of damage",
        "damaged vehicle photo"
    ],
    "POLICE_REPORT": [
        "police report",
        "fir",
        "first information report"
    ],
    "HOSPITAL_BILL": [
        "hospital bill",
        "medical bill",
        "hospital invoice"
    ],
    "DISCHARGE_SUMMARY": [
        "discharge summary",
        "discharge report"
    ]
}


def normalize(text):

    return re.sub(
        r"[^a-z0-9]+",
        " ",
        str(text).lower()
    ).strip()


def classify_document(text):

    text = normalize(text)

    for category, keywords in DOCUMENT_KEYWORDS.items():

        for keyword in keywords:

            pattern = (
                r"\b"
                + re.escape(normalize(keyword))
                + r"\b"
            )

            if re.search(pattern, text):
                return category

    return None


def build_evidence_checklist(
    required_documents,
    evidence_items
):

    checklist = []

    for requirement in required_documents:

        required_category = classify_document(
            requirement
        )

        matches = []

        for item in evidence_items:

            actual_category = classify_document(
                item.get("document_type", "")
            )

            if (
                required_category
                and actual_category == required_category
            ):

                matches.append({
                    "document_id": item.get("document_id"),
                    "filename": item.get("filename"),
                    "document_type": item.get("document_type"),
                    "verification_status": "AI_EXTRACTED"
                })

        if matches:

            status = "RECEIVED_UNVERIFIED"

        elif required_category is None:

            status = "MANUAL_CLASSIFICATION_REQUIRED"

        else:

            status = "MISSING"

        checklist.append({
            "requirement": requirement,
            "category": required_category,
            "status": status,
            "matched_documents": matches
        })

    received = sum(
        item["status"] == "RECEIVED_UNVERIFIED"
        for item in checklist
    )

    missing = sum(
        item["status"] == "MISSING"
        for item in checklist
    )

    total = len(checklist)

    return {
        "required_count": total,
        "received_count": received,
        "missing_count": missing,
        "document_availability_percentage": (
            round(received / total * 100, 2)
            if total else None
        ),
        "checklist": checklist,
        "status": (
            "CHECKLIST_AVAILABLE"
            if total > 0
            else "REQUIREMENTS_UNAVAILABLE"
        ),
        "authenticity_verified": False,
        "requires_human_verification": True
    }
