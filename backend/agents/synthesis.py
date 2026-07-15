from __future__ import annotations

import asyncio
import time
from concurrent.futures import ThreadPoolExecutor

from groq import Groq

from agents.state import ResearchState
from config import settings

_client = Groq(api_key=settings.groq_api_key)
_executor = ThreadPoolExecutor(max_workers=4)

# Best Groq model for long-form synthesis
_MODEL = "llama-3.3-70b-versatile"

_SYSTEM_PROMPT = """You are an expert research analyst and technical writer. Write comprehensive, well-structured research reports in Markdown.

Your reports must:
- Start with a compelling executive summary
- Use clear headings (## for sections, ### for subsections)
- Include specific data points, statistics, and examples
- Add a "Key Takeaways" section
- Reference sources as [1], [2], etc. inline
- End with a "Sources" section listing all references
- Be analytical, not just descriptive
- Use tables where appropriate for comparisons
- Be 600-900 words"""


async def synthesis_node(state: ResearchState) -> dict:
    """Stream the final research report from Groq and forward each chunk to the frontend."""
    send = state.get("send_event")
    loop = asyncio.get_event_loop()

    async def emit(msg: str, status: str = "active") -> None:
        if send:
            await send(
                "agent_update",
                {
                    "agentId": "synthesis",
                    "name": "Synthesis Agent",
                    "status": status,
                    "message": msg,
                    "timestamp": int(time.time() * 1000),
                },
            )

    await emit("Writing comprehensive research report...")

    # Build prompt context
    facts = state.get("facts", [])
    search_results = state.get("search_results", [])[:8]
    rag_results = state.get("rag_results", [])[:5]

    facts_text = (
        "\n".join(f"- {f}" for f in facts[:12]) if facts else "No facts extracted."
    )

    sources_text = "\n".join(
        f"[{i + 1}] {r.get('title', 'Unknown')} ({r.get('url', '')}): "
        f"{r.get('content', '')[:200]}..."
        for i, r in enumerate(search_results)
    )

    rag_text = "\n".join(r.get("text", "")[:150] for r in rag_results)

    user_prompt = f"""Write a comprehensive research report on: "{state['query']}"

Verified Facts:
{facts_text}

Source Materials:
{sources_text}

Additional Context:
{rag_text}

Write the full report now. Use inline citations [1], [2] etc. when referencing the numbered sources above."""

    # Stream from a thread (Groq SDK is synchronous)
    report_chunks: list[str] = []
    total_tokens = 0

    def stream_sync() -> int:
        nonlocal total_tokens
        stream = _client.chat.completions.create(
            model=_MODEL,
            max_tokens=2000,
            stream=True,
            messages=[
                {"role": "system", "content": _SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
        )
        for chunk in stream:
            delta = chunk.choices[0].delta
            if delta.content:
                report_chunks.append(delta.content)
                if send:
                    future = asyncio.run_coroutine_threadsafe(
                        send("report_chunk", {"content": delta.content}),
                        loop,
                    )
                    try:
                        future.result(timeout=5)
                    except Exception:
                        pass
            # Groq sends usage in the last chunk's x_groq field
            if hasattr(chunk, "x_groq") and chunk.x_groq and hasattr(chunk.x_groq, "usage"):
                u = chunk.x_groq.usage
                if u:
                    total_tokens = (u.prompt_tokens or 0) + (u.completion_tokens or 0)
        return total_tokens

    await loop.run_in_executor(_executor, stream_sync)

    full_report = "".join(report_chunks)

    await emit(f"Report written — {len(full_report.split())} words", "complete")

    if send:
        await send("edge_active", {"from": "synthesis", "to": "citation"})
        await send(
            "cost_update",
            {
                "tokens": state["tokens_used"] + total_tokens,
                "cost": 0.0,  # Groq free tier
            },
        )

    return {
        "report": full_report,
        "cost": 0.0,
        "tokens_used": state["tokens_used"] + total_tokens,
    }
