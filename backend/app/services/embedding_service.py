import os
from functools import lru_cache

from dotenv import load_dotenv
from google.genai import types

from backend.app.services.llm_service import get_client

load_dotenv(".env", encoding="utf-8-sig")


@lru_cache(maxsize=256)
def embed_text(text: str, task_type="RETRIEVAL_DOCUMENT"):

    response = get_client().models.embed_content(
        model=os.environ["GEMINI_EMBEDDING_MODEL"],
        contents=text,
        config=types.EmbedContentConfig(
            task_type=task_type
        )
    )

    if not response.embeddings:
        raise RuntimeError("Embedding generation failed")

    return response.embeddings[0].values
