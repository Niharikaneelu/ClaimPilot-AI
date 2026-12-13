import json
from datetime import datetime, timezone

from backend.app.core.redis_client import redis_client


def set_claim_progress(claim_id, stage, status):

    data = {
        "claim_id": claim_id,
        "stage": stage,
        "status": status,
        "updated_at": datetime.now(
            timezone.utc
        ).isoformat()
    }

    redis_client.setex(
        f"claim:progress:{claim_id}",
        3600,
        json.dumps(data)
    )


def get_claim_progress(claim_id):

    value = redis_client.get(
        f"claim:progress:{claim_id}"
    )

    return json.loads(value) if value else None
