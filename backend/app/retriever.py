"""
RAG retriever:
  - Embeds a question with the same model used during ingestion
  - Queries ChromaDB for top-K most similar chunks
  - Returns chunks + source metadata
"""

from functools import lru_cache
from sentence_transformers import SentenceTransformer
import chromadb
from chromadb.config import Settings as ChromaSettings

from app.config import settings


@lru_cache(maxsize=1)
def _get_model() -> SentenceTransformer:
    return SentenceTransformer(settings.embedding_model)


@lru_cache(maxsize=1)
def _get_collection():
    client = chromadb.PersistentClient(
        path=settings.chroma_db_path,
        settings=ChromaSettings(anonymized_telemetry=False),
    )
    return client.get_or_create_collection(
        name=settings.collection_name,
        metadata={"hnsw:space": "cosine"},
    )


def retrieve_chunks(question: str, top_k: int | None = None) -> list[dict]:
    """
    Embed the question and return the top-K most relevant document chunks.

    Returns a list of dicts:
      { "text": str, "source": str, "page_number": int, "distance": float }
    """
    k = top_k or settings.top_k_chunks
    model = _get_model()
    collection = _get_collection()

    query_embedding = model.encode([question])[0].tolist()

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=k,
        include=["documents", "metadatas", "distances"],
    )

    chunks = []
    for doc, meta, dist in zip(
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0],
    ):
        chunks.append(
            {
                "text": doc,
                "source": meta.get("source", "unknown"),
                "page_number": meta.get("page_number", 0),
                "distance": round(dist, 4),
            }
        )

    return chunks
