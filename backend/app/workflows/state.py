from typing import TypedDict, Any


class ClaimState(TypedDict, total=False):
    claim_id: str
    claim_data: dict[str, Any]
    policy_intelligence: dict[str, Any]
    documents: list[dict[str, Any]]

    extracted_information: dict[str, Any]
    evidence_result: dict[str, Any]
    policy_result: dict[str, Any]
    fraud_result: dict[str, Any]

    missing_information: list[str]
    risk_score: float

    recommendation: str
    reasoning: list[str]
    errors: list[str]

    policyholder_recommendation: dict[str, Any]
    officer_report: dict[str, Any]

    requires_human_review: bool
