import uuid

from sqlalchemy import (
    Column, String, Numeric, Text,
    Integer, DateTime, ForeignKey
)
from sqlalchemy.sql import func

from backend.app.core.database import Base


class ClaimDecision(Base):
    __tablename__ = "claim_decisions"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4())
    )

    claim_id = Column(
        String(36),
        ForeignKey("claims.id"),
        nullable=False,
        index=True
    )

    reviewer_id = Column(String(100), nullable=False)

    decision = Column(String(50), nullable=False)
    reason = Column(Text, nullable=False)

    approved_amount = Column(
        Numeric(14, 2),
        nullable=True
    )

    ai_recommendation = Column(String(50), nullable=True)
    analysis_version = Column(Integer, nullable=True)

    previous_status = Column(String(50), nullable=False)
    new_status = Column(String(50), nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
