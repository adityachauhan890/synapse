from __future__ import annotations

import time

from agents.state import ResearchState
from rag.retrieval import hybrid_search


async def rag_node(state: ResearchState) -> dict:
    """Retrieve relevant context from the knowledge base using hybrid BM25 + semantic search."""
    send = state.get("send_event")

    async def emit(msg: str, status: str = "active") -> None:
        if send:
            await send(
                "agent_update",
                {
                    "agentId": "rag",
                    "name": "Knowledge Base Agent",
                    "status": status,
                    "message": msg,
                    "timestamp": int(time.time() * 1000),
                },
            )

    await emit("Searching knowledge base with hybrid retrieval (BM25 + semantic)...")

    rag_tasks = [
        t for t in state.get("tasks", []) if t["type"] in ("rag", "both")
    ]
    # Always search with the main query; supplement with task-specific queries
    queries = [state["query"]] + [t["query"] for t in rag_tasks]

    all_rag_results: list[dict] = []
    for query in queries[:3]:  # Limit to avoid excessive latency
        results = await hybrid_search(query, top_k=6)
        all_rag_results.extend(results)

    # Deduplicate by first 50 chars of text
    seen: set[str] = set()
    unique: list[dict] = []
    for r in all_rag_results:
        key = r.get("text", "")[:50]
        if key not in seen:
            seen.add(key)
            unique.append(r)

    await emit(
        f"Retrieved {len(unique)} relevant chunks from knowledge base",
        "complete",
    )

    if send:
        await send("edge_active", {"from": "rag", "to": "factcheck"})

    return {"rag_results": unique}
