import json
from redis.exceptions import RedisError
from datetime import datetime, timezone

from backend.app.core.redis_client import redis_client


def set_claim_progress(claim_id, stage, status):

    data = {
        "claim_id": claim_id,
        "stage": stage,
        "status": status,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    try:
        redis_client.setex(f"claim:progress:{claim_id}", 3600, json.dumps(data))
    except RedisError:
        # Progress is advisory. The SQL row remains authoritative.
        return


def get_claim_progress(claim_id):

    try:
        value = redis_client.get(f"claim:progress:{claim_id}")
        return json.loads(value) if value else None
    except (RedisError, ValueError):
        return None
