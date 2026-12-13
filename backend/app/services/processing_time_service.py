import math
from decimal import Decimal
from statistics import median

from backend.app.core.database import SessionLocal
from backend.app.models.claim_history import HistoricalClaim


def percentile(values, p):

    values = sorted(values)

    index = (len(values) - 1) * p

    lower = math.floor(index)
    upper = math.ceil(index)

    if lower == upper:
        return values[lower]

    return (
        values[lower]
        + (values[upper] - values[lower])
        * (index - lower)
    )


def estimate_processing_time(
    claim_type,
    claim_amount,
    evidence_complete=None
):

    amount = Decimal(str(claim_amount))

    with SessionLocal() as db:

        query = db.query(HistoricalClaim).filter(
            HistoricalClaim.claim_type == claim_type.upper(),
            HistoricalClaim.data_source == "SYNTHETIC_DEMO"
        )

        if amount <= 25000:

            query = query.filter(
                HistoricalClaim.claim_amount <= 25000
            )

        elif amount <= 100000:

            query = query.filter(
                HistoricalClaim.claim_amount > 25000,
                HistoricalClaim.claim_amount <= 100000
            )

        else:

            query = query.filter(
                HistoricalClaim.claim_amount > 100000
            )

        if evidence_complete is not None:

            query = query.filter(
                HistoricalClaim.evidence_complete
                == evidence_complete
            )

        records = query.all()

        if len(records) < 10:

            return {
                "status": "INSUFFICIENT_DATA",
                "sample_size": len(records),
                "estimated_days": None
            }

        days = [
            record.processing_days
            for record in records
        ]

        return {
            "status": "ESTIMATED",
            "estimated_days": round(median(days)),
            "typical_range": {
                "minimum_days": math.floor(
                    percentile(days, 0.25)
                ),
                "maximum_days": math.ceil(
                    percentile(days, 0.75)
                )
            },
            "sample_size": len(records),
            "method": "HISTORICAL_MEDIAN_AND_IQR",
            "evidence_complete": evidence_complete,
            "data_source": "SYNTHETIC_DEMO",
            "guaranteed": False,
            "disclaimer": (
                "Demonstration estimate based on synthetic "
                "historical records, not actual insurer "
                "performance or a settlement deadline."
            )
        }
