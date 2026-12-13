import random
from decimal import Decimal

from backend.app.core.database import SessionLocal
from backend.app.models.claim_history import HistoricalClaim

rng = random.Random(2026)

amount_bands = [
    (5000, 25000, 3, 10),
    (25001, 100000, 7, 25),
    (100001, 500000, 15, 60)
]

with SessionLocal() as db:

    existing = db.query(HistoricalClaim).filter(
        HistoricalClaim.data_source == "SYNTHETIC_DEMO"
    ).count()

    added = 0

    for claim_type in ["MOTOR", "HEALTH"]:

        for minimum, maximum, min_days, max_days in amount_bands:

            for evidence_complete in [True, False]:

                count = db.query(HistoricalClaim).filter(
                    HistoricalClaim.data_source == "SYNTHETIC_DEMO",
                    HistoricalClaim.claim_type == claim_type,
                    HistoricalClaim.claim_amount >= minimum,
                    HistoricalClaim.claim_amount <= maximum,
                    HistoricalClaim.evidence_complete == evidence_complete
                ).count()

                required = max(0, 100 - count)

                for _ in range(required):

                    amount = rng.randint(minimum, maximum)
                    days = rng.randint(min_days, max_days)

                    if not evidence_complete:
                        days += rng.randint(5, 20)

                    db.add(HistoricalClaim(
                        claim_type=claim_type,
                        claim_amount=Decimal(amount),
                        evidence_complete=evidence_complete,
                        processing_days=days,
                        outcome=rng.choice([
                            "APPROVED",
                            "APPROVED",
                            "REJECTED"
                        ]),
                        data_source="SYNTHETIC_DEMO"
                    ))

                    added += 1

    db.commit()

    print("Existing historical records:", existing)
    print("Additional records created:", added)
    print("Total records:", existing + added)
