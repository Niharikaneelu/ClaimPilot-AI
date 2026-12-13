import json
from fastapi.encoders import jsonable_encoder
from redis.exceptions import RedisError
from backend.app.core.redis_client import redis_client
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.auth import get_current_user
from backend.app.models.user import User
from backend.app.models.policy import Policy

router = APIRouter(prefix="/api/policies", tags=["Policies"])


@router.get("")
def list_policies(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
):

    query = db.query(Policy)

    if user.role == "POLICYHOLDER":
        query = query.filter(Policy.owner_id == user.id)

    elif user.role not in {"OFFICER", "ADMIN"}:
        raise HTTPException(403, "Insufficient permissions")

    key = None
    try:
        generation = redis_client.get("policies:generation") or "0"
        key = f"policies:{generation}:{user.role}:{user.id}"
        cached = redis_client.get(key)
        if cached:
            return json.loads(cached)
    except (RedisError, ValueError):
        key = None
    data = [
        {
            "policy_number": policy.policy_number,
            "policyholder_name": policy.policyholder_name,
            "policy_type": policy.policy_type,
            "coverage_limit": policy.coverage_limit,
            "deductible": policy.deductible,
            "start_date": policy.start_date,
            "end_date": policy.end_date,
            "covered_events": policy.covered_events,
            "exclusions": policy.exclusions,
            "required_documents": policy.required_documents,
            "is_active": policy.is_active,
        }
        for policy in query.all()
    ]
    if key:
        try:
            redis_client.setex(key, 30, json.dumps(jsonable_encoder(data)))
        except RedisError:
            return data
    return data
