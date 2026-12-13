from datetime import date
from decimal import Decimal

from backend.app.core.database import SessionLocal
from backend.app.models.policy import Policy


policies = [
    Policy(
        policy_number="POL-2026-001",
        policyholder_name="Demo Customer",
        policy_type="MOTOR",
        coverage_limit=Decimal("500000"),
        deductible=Decimal("5000"),
        start_date=date(2026, 1, 1),
        end_date=date(2026, 12, 31),
        covered_events=["road accident", "collision", "theft"],
        exclusions=["wear and tear", "intentional damage"],
        required_documents=[
            "Repair estimate",
            "Photographs of damage"
        ],
        is_active=True
    ),
    Policy(
        policy_number="POL-2026-002",
        policyholder_name="Demo Customer 2",
        policy_type="HEALTH",
        coverage_limit=Decimal("300000"),
        deductible=Decimal("2000"),
        start_date=date(2026, 1, 1),
        end_date=date(2026, 12, 31),
        covered_events=["hospitalization", "accident"],
        exclusions=["cosmetic treatment"],
        required_documents=[
            "Hospital bill",
            "Discharge summary"
        ],
        is_active=True
    )
]

with SessionLocal() as db:
    for policy in policies:
        db.merge(policy)

    db.commit()

print("Demo policies seeded successfully")
