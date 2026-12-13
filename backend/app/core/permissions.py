from fastapi import HTTPException

FINAL_STATUSES = {
    "APPROVED",
    "REJECTED",
    "SETTLED"
}


def check_claim_access(claim, user):

    if claim is None:
        raise HTTPException(404, "Claim not found")

    if user.role in {"OFFICER", "ADMIN"}:
        return claim

    if (
        user.role == "POLICYHOLDER"
        and claim.owner_id == user.id
    ):
        return claim

    raise HTTPException(404, "Claim not found")


def check_document_upload_access(claim, user):

    check_claim_access(claim, user)

    if user.role != "POLICYHOLDER":
        raise HTTPException(403, "Policyholder access required")

    if claim.status in FINAL_STATUSES:
        raise HTTPException(409, "Claim already finalized")

    return claim
