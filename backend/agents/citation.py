from __future__ import annotations

import re
import time

from agents.state import Citation, ResearchState


async def citation_node(state: ResearchState) -> dict:
    """Extract, validate and broadcast citations from the finished report."""
    send = state.get("send_event")

    async def emit(msg: str, status: str = "active") -> None:
        if send:
            await send(
                "agent_update",
                {
                    "agentId": "citation",
                    "name": "Citation Agent",
                    "status": status,
                    "message": msg,
                    "timestamp": int(time.time() * 1000),
                },
            )

    await emit("Extracting and validating citations...")

    report = state.get("report", "")
    search_results = state.get("search_results", [])

    # Collect which citation indices were actually used in the report
    cited_indices: set[int] = {
        int(m) for m in re.findall(r"\[(\d+)\]", report) if m.isdigit()
    }

    citations: list[Citation] = []
    for i, result in enumerate(search_results[:15], start=1):
        if not result.get("url"):
            continue
        citation: Citation = {
            "id": i,
            "url": result["url"],
            "title": result.get("title", f"Source {i}"),
            "snippet": result.get("content", "")[:150] + "...",
        }
        citations.append(citation)

        # Notify frontend only for citations actually referenced in the report
        if send and i in cited_indices:
            await send("citation_added", citation)

    await emit(f"Formatted {len(citations)} citations", "complete")

    return {"citations": citations, "status": "complete"}
