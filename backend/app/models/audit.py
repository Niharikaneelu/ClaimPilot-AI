import uuid

from sqlalchemy import (
    Column, String, DateTime, JSON, ForeignKey
)
from sqlalchemy.sql import func

from backend.app.core.database import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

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

    actor_id = Column(String(100), nullable=False)
    actor_type = Column(String(50), nullable=False)

    action = Column(String(100), nullable=False)

    details = Column(JSON, nullable=False, default=dict)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
