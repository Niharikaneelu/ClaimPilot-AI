import hashlib

from pathlib import Path
from datetime import datetime, timezone

from pypdf import PdfReader
from langchain_text_splitters import RecursiveCharacterTextSplitter

from backend.app.core.mongodb import mongo_db
from backend.app.services.embedding_service import embed_text


def read_policy(path):

    path = Path(path)

    if path.suffix.lower() == ".pdf":
        reader = PdfReader(path)

        return "\n".join(
            page.extract_text() or ""
            for page in reader.pages
        )

    return path.read_text(encoding="utf-8-sig")


def ingest_policy(policy_number, path):

    text = read_policy(path)

    if not text.strip():
        raise ValueError("Policy document contains no readable text")

    document_hash = hashlib.sha256(
        text.encode("utf-8")
    ).hexdigest()

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=80,
        separators=["\n\n", "\nCLAUSE", "\n", " "]
    )

    chunks = splitter.split_text(text)

    collection = mongo_db.policy_chunks

    collection.create_index(
        [
            ("policy_number", 1),
            ("document_hash", 1),
            ("chunk_index", 1)
        ],
        unique=True
    )

    records = []

    for index, chunk in enumerate(chunks):

        embedding = embed_text(chunk)

        records.append({
            "policy_number": policy_number,
            "document_hash": document_hash,
            "chunk_index": index,
            "text": chunk,
            "embedding": embedding,
            "source": Path(path).name,
            "created_at": datetime.now(timezone.utc)
        })

    for record in records:

        collection.update_one(
            {
                "policy_number": policy_number,
                "document_hash": document_hash,
                "chunk_index": record["chunk_index"]
            },
            {"$set": record},
            upsert=True
        )

    mongo_db.policy_document_registry.update_one(
        {"policy_number": policy_number},
        {"$set": {"active_document_hash": document_hash}},
        upsert=True
    )

    return len(records)
