from datetime import datetime, timezone

from backend.app.core.mongodb import mongo_db


def save_document_extraction(
    document_id,
    claim_id,
    filename,
    extracted_data,
    analysis_version=1
):
    record = {
        "document_id": document_id,
        "claim_id": claim_id,
        "filename": filename,
        "extracted_data": extracted_data,
        "analysis_version": analysis_version,
        "updated_at": datetime.now(timezone.utc)
    }

    mongo_db.document_extractions.update_one(
        {
            "document_id": document_id,
            "analysis_version": analysis_version
        },
        {
            "$set": record,
            "$setOnInsert": {
                "created_at": datetime.now(timezone.utc)
            }
        },
        upsert=True
    )


def get_claim_extractions(claim_id):
    return list(
        mongo_db.document_extractions.aggregate([
            {
                "$match": {
                    "claim_id": claim_id
                }
            },
            {
                "$sort": {
                    "analysis_version": -1
                }
            },
            {
                "$group": {
                    "_id": "$document_id",
                    "latest": {"$first": "$$ROOT"}
                }
            },
            {
                "$replaceRoot": {
                    "newRoot": "$latest"
                }
            },
            {
                "$project": {"_id": 0}
            }
        ])
    )
