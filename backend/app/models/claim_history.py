import uuid

from sqlalchemy import (
    Column, String, Integer, Numeric,
    Boolean
)

from backend.app.core.database import Base


class HistoricalClaim(Base):
    __tablename__ = "historical_claims"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4())
    )

    claim_type = Column(
        String(50),
        nullable=False,
        index=True
    )

    claim_amount = Column(
        Numeric(14, 2),
        nullable=False
    )

    evidence_complete = Column(
        Boolean,
        nullable=False
    )

    processing_days = Column(
        Integer,
        nullable=False
    )

    outcome = Column(
        String(50),
        nullable=False
    )

    data_source = Column(
        String(50),
        nullable=False
    )
