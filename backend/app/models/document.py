import uuid

from sqlalchemy import (
    Column, String, Integer, DateTime,
    ForeignKey, JSON
)
from sqlalchemy.sql import func

from backend.app.core.database import Base


class ClaimDocument(Base):
    __tablename__ = "claim_documents"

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

    original_filename = Column(String(255), nullable=False)
    stored_path = Column(String(500), nullable=False)
    mime_type = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=False)
    sha256 = Column(String(64), nullable=False, index=True)

    status = Column(
        String(50),
        default="UPLOADED",
        nullable=False
    )

    extracted_data = Column(JSON, nullable=True)

    uploaded_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
