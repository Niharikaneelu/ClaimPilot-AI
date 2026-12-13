import uuid

from sqlalchemy import Column, String, Numeric, DateTime, Text
from sqlalchemy.sql import func

from backend.app.core.database import Base


class Claim(Base):
    __tablename__ = "claims"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4())
    )

    policy_number = Column(String(100), nullable=False, index=True)
    claimant_name = Column(String(150), nullable=False)
    claim_type = Column(String(50), nullable=False)
    claim_amount = Column(Numeric(14, 2), nullable=False)
    description = Column(Text, nullable=False)
    owner_id = Column(String(36), nullable=True)
    status = Column(
        String(50),
        nullable=False,
        default="SUBMITTED"
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )
