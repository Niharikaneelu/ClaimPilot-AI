from pymongo import ASCENDING, DESCENDING
from backend.app.core.mongodb import mongo_db


def initialize_mongodb():

    mongo_db.document_extractions.create_index(
        [
            ("document_id", ASCENDING),
            ("analysis_version", ASCENDING)
        ],
        unique=True
    )

    mongo_db.document_extractions.create_index("claim_id")

    mongo_db.claim_analysis_history.create_index(
        [
            ("claim_id", ASCENDING),
            ("analysis_version", DESCENDING)
        ],
        unique=True
    )

    mongo_db.agent_execution_logs.create_index(
        [
            ("claim_id", ASCENDING),
            ("created_at", DESCENDING)
        ]
    )

    for collection in [
        "evidence_reports",
        "policyholder_recommendations",
        "officer_reports"
    ]:
        mongo_db[collection].create_index(
            [
                ("claim_id", ASCENDING),
                ("analysis_version", DESCENDING)
            ],
            unique=True
        )

    print("MongoDB collections initialized successfully")

    for collection in mongo_db.list_collection_names():
        print(collection)


if __name__ == "__main__":
    initialize_mongodb()
