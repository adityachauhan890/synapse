from __future__ import annotations

from rag.retrieval import upsert_chunks


async def ingest_text(
    text: str,
    source_url: str = "",
    title: str = "",
    session_id: str | None = None,
) -> int:
    """Chunk text and ingest into Qdrant.

    Returns the number of chunks created.
    """
    chunks = _chunk_text(text, chunk_size=400, overlap=50)
    docs = [
        {
            "id": abs(hash(f"{source_url}_{i}_{chunk[:20]}")) % (10**9),
            "text": chunk,
            "metadata": {
                "url": source_url,
                "title": title,
                "session_id": session_id or "global",
            },
        }
        for i, chunk in enumerate(chunks)
    ]
    await upsert_chunks(docs)
    return len(docs)


async def ingest_document(
    content: bytes, filename: str, session_id: str | None = None
) -> int:
    """Ingest a PDF or plain-text file.

    Returns the number of chunks created.
    """
    text = ""
    if filename.lower().endswith(".pdf"):
        try:
            import fitz  # pymupdf

            doc = fitz.open(stream=content, filetype="pdf")
            text = "\n".join(page.get_text() for page in doc)
        except Exception:
            text = content.decode("utf-8", errors="ignore")
    else:
        text = content.decode("utf-8", errors="ignore")

    return await ingest_text(text, title=filename, session_id=session_id)


def _chunk_text(text: str, chunk_size: int = 400, overlap: int = 50) -> list[str]:
    """Split text into overlapping word-count chunks."""
    words = text.split()
    chunks: list[str] = []
    step = chunk_size - overlap
    for i in range(0, len(words), step):
        chunk = " ".join(words[i : i + chunk_size])
        if chunk.strip():
            chunks.append(chunk)
    return chunks
