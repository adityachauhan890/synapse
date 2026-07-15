from __future__ import annotations

import asyncio
import time

from agents.state import ResearchState, SearchResult
from tools.tavily_tool import web_search


async def search_node(state: ResearchState) -> dict:
    """Execute web searches for all 'search' and 'both' tasks, then ingest results into RAG."""
    send = state.get("send_event")

    async def emit(msg: str, status: str = "active") -> None:
        if send:
            await send(
                "agent_update",
                {
                    "agentId": "search",
                    "name": "Web Search Agent",
                    "status": status,
                    "message": msg,
                    "timestamp": int(time.time() * 1000),
                },
            )

    await emit("Searching the web for relevant information...")

    search_tasks = [
        t for t in state.get("tasks", []) if t["type"] in ("search", "both")
    ]
    all_results: list[SearchResult] = []

    for task in search_tasks:
        await emit(f"Searching: \"{task['query']}\"")
        results = await web_search(task["query"], max_results=5)
        all_results.extend(results)

        # Fire-and-forget: ingest results into RAG for later retrieval
        from rag.ingestion import ingest_text

        for r in results:
            if r.get("content"):
                asyncio.create_task(
                    ingest_text(
                        r["content"],
                        r.get("url", ""),
                        r.get("title", ""),
                        state["session_id"],
                    )
                )

    # Deduplicate by URL
    seen_urls: set[str] = set()
    unique_results: list[SearchResult] = []
    for r in all_results:
        url = r.get("url", "")
        if url and url not in seen_urls:
            seen_urls.add(url)
            unique_results.append(r)
        elif not url:
            unique_results.append(r)

    await emit(f"Found {len(unique_results)} unique sources", "complete")

    if send:
        await send("edge_active", {"from": "search", "to": "rag"})

    return {"search_results": unique_results}
