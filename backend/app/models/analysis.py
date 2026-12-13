from sqlalchemy import (
    Column, String, Float, Boolean,
    DateTime, JSON, ForeignKey
)
from sqlalchemy.sql import func

from backend.app.core.database import Base


class ClaimAnalysis(Base):
    __tablename__ = "claim_analyses"

    claim_id = Column(
        String(36),
        ForeignKey("claims.id"),
        primary_key=True
    )

    extracted_information = Column(JSON, default=dict)
    policy_result = Column(JSON, default=dict)
    fraud_result = Column(JSON, default=dict)

    missing_information = Column(JSON, default=list)
    reasoning = Column(JSON, default=list)
    errors = Column(JSON, default=list)

    risk_score = Column(Float, nullable=True)
    recommendation = Column(String(50), nullable=False)

    requires_human_review = Column(
        Boolean,
        default=True,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )
