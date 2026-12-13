from datetime import datetime, timezone

from pymongo import DESCENDING, ReturnDocument

from backend.app.core.mongodb import mongo_db


def prior_result(claim_id, event_id):
    return mongo_db.claim_analysis_history.find_one(
        {"_id": event_id, "claim_id": claim_id}
    )


def save_analysis_history(claim_id, result, event_id=None):
    if event_id:
        prior = prior_result(claim_id, event_id)
        if prior:
            return prior["analysis_version"]

    counter = mongo_db.analysis_counters.find_one_and_update(
        {"_id": claim_id},
        {"$inc": {"version": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )

    version = counter["version"]

    record = {
        "claim_id": claim_id,
        "analysis_version": version,
        "created_at": datetime.now(timezone.utc),
        "extracted_information": result.get("extracted_information", {}),
        "evidence_result": result.get("evidence_result", {}),
        "policy_result": result.get("policy_result", {}),
        "fraud_result": result.get("fraud_result", {}),
        "recommendation": result.get("recommendation"),
        "reasoning": result.get("reasoning", []),
        "missing_information": result.get("missing_information", []),
        "policy_intelligence": result.get("policy_intelligence", {}),
        "errors": result.get("errors", []),
        "risk_score": result.get("risk_score"),
        "requires_human_review": True,
        "policyholder_recommendation": result.get("policyholder_recommendation", {}),
        "officer_report": result.get("officer_report", {}),
    }

    if event_id:
        record["_id"] = event_id
    mongo_db.claim_analysis_history.insert_one(record)

    return version


def get_analysis_history(claim_id):

    return list(
        mongo_db.claim_analysis_history.find({"claim_id": claim_id}, {"_id": 0}).sort(
            "analysis_version", DESCENDING
        )
    )


def get_latest_analysis(claim_id):

    return mongo_db.claim_analysis_history.find_one(
        {"claim_id": claim_id}, {"_id": 0}, sort=[("analysis_version", DESCENDING)]
    )
