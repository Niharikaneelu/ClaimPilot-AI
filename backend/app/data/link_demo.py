"""Associate only unassigned synthetic policies with a registered demo user."""

from backend.app.core.database import SessionLocal
from backend.app.models.user import User
from backend.app.models.policy import Policy
from backend.app.core.redis_client import redis_client

if __name__ == "__main__":
    email = input("Registered demo customer email: ").strip().casefold()
    with SessionLocal.begin() as db:
        user = (
            db.query(User)
            .filter_by(email=email, role="POLICYHOLDER", is_active=True)
            .one()
        )
        policies = (
            db.query(Policy)
            .filter(
                Policy.policy_number.in_(["POL-2026-001", "POL-2026-002"]),
                Policy.owner_id.is_(None),
                Policy.policyholder_name.in_(["Demo Customer", "Demo Customer 2"]),
            )
            .with_for_update()
            .all()
        )
        for policy in policies:
            policy.owner_id = user.id
        count = len(policies)
    redis_client.incr("policies:generation")
    print(f"Assigned {count} synthetic policies")
