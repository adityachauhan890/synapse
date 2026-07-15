from __future__ import annotations

import asyncio

import numpy as np
from fastembed import TextEmbedding
from qdrant_client import AsyncQdrantClient
from qdrant_client import models as qdrant_models
from rank_bm25 import BM25Okapi

from config import settings

EMBEDDING_MODEL = "BAAI/bge-small-en-v1.5"
VECTOR_SIZE = 384

_client: AsyncQdrantClient | None = None
_embedder: TextEmbedding | None = None

# In-memory BM25 index: {collection_name: (bm25_index, doc_ids, doc_texts)}
_bm25_index: dict = {}


def get_embedder() -> TextEmbedding:
    global _embedder
    if _embedder is None:
        _embedder = TextEmbedding(EMBEDDING_MODEL)
    return _embedder


def get_qdrant() -> AsyncQdrantClient:
    global _client
    if _client is None:
        if settings.qdrant_url == ":memory:":
            _client = AsyncQdrantClient(location=":memory:")
        else:
            _client = AsyncQdrantClient(
                url=settings.qdrant_url,
                api_key=settings.qdrant_api_key or None,
            )
    return _client


async def init_collection() -> None:
    """Ensure the Qdrant collection exists, creating it if necessary."""
    client = get_qdrant()
    try:
        await client.get_collection(settings.collection_name)
    except Exception:
        await client.create_collection(
            collection_name=settings.collection_name,
            vectors_config=qdrant_models.VectorParams(
                size=VECTOR_SIZE,
                distance=qdrant_models.Distance.COSINE,
            ),
        )


async def upsert_chunks(chunks: list[dict], collection: str | None = None) -> None:
    """Insert or update chunks in Qdrant and refresh the BM25 index.

    Each chunk must be a dict with keys: id, text, metadata (optional).
    """
    collection = collection or settings.collection_name
    client = get_qdrant()
    embedder = get_embedder()

    texts = [c["text"] for c in chunks]
    loop = asyncio.get_event_loop()
    vectors = await loop.run_in_executor(
        None, lambda: [v.tolist() for v in embedder.embed(texts)]
    )

    points = [
        qdrant_models.PointStruct(
            id=c["id"],
            vector=v,
            payload={"text": c["text"], **c.get("metadata", {})},
        )
        for c, v in zip(chunks, vectors)
    ]
    await client.upsert(collection_name=collection, points=points)

    # Update BM25 index
    ids = [c["id"] for c in chunks]
    existing = _bm25_index.get(collection, (None, [], []))
    all_ids = existing[1] + ids
    all_texts = existing[2] + texts
    all_tokenized = [t.lower().split() for t in all_texts]
    _bm25_index[collection] = (BM25Okapi(all_tokenized), all_ids, all_texts)


async def hybrid_search(
    query: str, top_k: int = 8, collection: str | None = None
) -> list[dict]:
    """Hybrid BM25 + semantic search.

    Returns a list of dicts with keys: text, url, title, score.
    Results are sorted by a weighted combination of normalised scores.
    """
    collection = collection or settings.collection_name
    client = get_qdrant()
    embedder = get_embedder()

    loop = asyncio.get_event_loop()
    query_vector = await loop.run_in_executor(
        None, lambda: next(iter(embedder.embed([query]))).tolist()
    )

    # --- Semantic search ---
    try:
        semantic_results = await client.search(
            collection_name=collection,
            query_vector=query_vector,
            limit=top_k,
            with_payload=True,
        )
    except Exception:
        semantic_results = []

    scored: dict[str, dict] = {}
    for r in semantic_results:
        doc_id = str(r.id)
        scored[doc_id] = {
            "text": r.payload.get("text", ""),
            "url": r.payload.get("url", ""),
            "title": r.payload.get("title", ""),
            "semantic_score": r.score,
            "bm25_score": 0.0,
        }

    # --- BM25 search ---
    bm25_data = _bm25_index.get(collection)
    if bm25_data and bm25_data[0]:
        bm25_idx, doc_ids, doc_texts = bm25_data
        tokenized_query = query.lower().split()
        bm25_scores = bm25_idx.get_scores(tokenized_query)
        top_bm25 = np.argsort(bm25_scores)[::-1][:top_k]
        for i in top_bm25:
            if bm25_scores[i] > 0:
                doc_id = str(doc_ids[i])
                if doc_id not in scored:
                    scored[doc_id] = {
                        "text": doc_texts[i],
                        "url": "",
                        "title": "",
                        "semantic_score": 0.0,
                        "bm25_score": 0.0,
                    }
                scored[doc_id]["bm25_score"] = float(bm25_scores[i])

    # --- Normalise and combine (RRF-style weighted sum) ---
    results = list(scored.values())
    if not results:
        return []

    max_sem = max(r["semantic_score"] for r in results) or 1.0
    max_bm25 = max(r["bm25_score"] for r in results) or 1.0

    for r in results:
        r["score"] = (
            0.6 * (r["semantic_score"] / max_sem)
            + 0.4 * (r["bm25_score"] / max_bm25)
        )

    results.sort(key=lambda x: x["score"], reverse=True)
    return results[:top_k]
