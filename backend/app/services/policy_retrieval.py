import math

from backend.app.core.mongodb import mongo_db
from backend.app.services.embedding_service import embed_text


def cosine_similarity(a, b):

    if len(a) != len(b):
        raise ValueError("Embedding dimensions do not match")

    dot = sum(x * y for x, y in zip(a, b))

    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))

    if not norm_a or not norm_b:
        return 0.0

    return dot / (norm_a * norm_b)


def retrieve_policy_clauses(policy_number, query, top_k=4):

    registry = mongo_db.policy_document_registry.find_one({
        "policy_number": policy_number
    })

    if not registry:
        return []

    query_embedding = embed_text(
        query,
        task_type="RETRIEVAL_QUERY"
    )

    results = []

    documents = mongo_db.policy_chunks.find({
        "policy_number": policy_number,
        "document_hash": registry["active_document_hash"]
    })

    for document in documents:

        score = cosine_similarity(
            query_embedding,
            document["embedding"]
        )

        results.append({
            "chunk_index": document["chunk_index"],
            "source": document["source"],
            "text": document["text"],
            "similarity": round(score, 4)
        })

    return sorted(
        results,
        key=lambda item: item["similarity"],
        reverse=True
    )[:top_k]
