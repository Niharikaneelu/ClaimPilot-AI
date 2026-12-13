import uuid
import hashlib
import logging
from backend.app.services.kafka_producer import publish_claim_event
from backend.app.services.mongo_repository import save_document_extraction
from pathlib import Path
from backend.app.core.auth import get_current_user
from backend.app.models.user import User
from backend.app.core.permissions import (
    check_claim_access,
    check_document_upload_access
)

import filetype

from fastapi import (
    APIRouter, Depends,
    HTTPException, UploadFile, File
)
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.claim import Claim
from backend.app.models.document import ClaimDocument
from backend.app.services.document_service import analyze_document

router = APIRouter(
    prefix="/api/claims",
    tags=["Documents"]
)

logger = logging.getLogger(__name__)

UPLOAD_DIR = Path("backend/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 10 * 1024 * 1024

ALLOWED_TYPES = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png"
}


@router.post("/{claim_id}/documents", status_code=201)
def upload_document(
    claim_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    claim = db.get(Claim, claim_id)

    check_document_upload_access(claim, user)

    claim = db.get(Claim, claim_id)

    if not claim:
        raise HTTPException(404, "Claim not found")

    content = file.file.read(MAX_FILE_SIZE + 1)

    if not content:
        raise HTTPException(400, "Empty file")

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(413, "Maximum file size is 10 MB")

    detected = filetype.guess(content)

    if not detected or detected.mime not in ALLOWED_TYPES:
        raise HTTPException(415, "Unsupported file type")

    mime_type = detected.mime

    file_hash = hashlib.sha256(content).hexdigest()

    existing = db.query(ClaimDocument).filter(
        ClaimDocument.claim_id == claim_id,
        ClaimDocument.sha256 == file_hash
    ).first()

    if existing:
        raise HTTPException(
            409, "This document was already uploaded"
        )

    document_id = str(uuid.uuid4())

    path = UPLOAD_DIR / (
        document_id + ALLOWED_TYPES[mime_type]
    )

    path.write_bytes(content)

    document = ClaimDocument(
        id=document_id,
        claim_id=claim_id,
        original_filename=(file.filename or "document")[:255],
        stored_path=str(path),
        mime_type=mime_type,
        file_size=len(content),
        sha256=file_hash,
        status="UPLOADED"
    )

    db.add(document)
    db.commit()


    try:
        document.extracted_data = analyze_document(
            str(path), mime_type
        )

        save_document_extraction(
            document_id=document.id,
            claim_id=claim_id,
            filename=document.original_filename,
            extracted_data=document.extracted_data
        )

        document.status = "ANALYZED"

    except Exception:
        logger.exception("Document analysis failed")
        document.status = "ANALYSIS_FAILED"

    db.commit()
    db.refresh(document)
    reassessment_queued = False

    if document.status == "ANALYZED":
        try:
            publish_claim_event(
                claim_id=claim_id,
                event_type="DOCUMENT_ANALYZED",
                document_id=document.id
            )

            reassessment_queued = True

        except Exception:
            logger.exception(
                "Document reassessment dispatch failed"
            )
    return {
        "document_id": document.id,
        "claim_id": claim_id,
        "filename": document.original_filename,
        "status": document.status,
        "extracted_data": document.extracted_data,
        "reassessment_queued": reassessment_queued,
    }


@router.get("/{claim_id}/documents")
def get_documents(
    claim_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    claim = db.get(Claim, claim_id)

    check_claim_access(claim, user)

    documents = db.query(ClaimDocument).filter(
        ClaimDocument.claim_id == claim_id
    ).all()

    return [
        {
            "document_id": doc.id,
            "filename": doc.original_filename,
            "mime_type": doc.mime_type,
            "status": doc.status,
            "extracted_data": doc.extracted_data
        }
        for doc in documents
    ]

    if not db.get(Claim, claim_id):
        raise HTTPException(404, "Claim not found")

    documents = db.query(ClaimDocument).filter(
        ClaimDocument.claim_id == claim_id
    ).all()

    return [
        {
            "document_id": doc.id,
            "filename": doc.original_filename,
            "mime_type": doc.mime_type,
            "status": doc.status,
            "extracted_data": doc.extracted_data
        }
        for doc in documents
    ]
