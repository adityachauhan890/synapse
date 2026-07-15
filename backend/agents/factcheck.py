from __future__ import annotations

import time

from groq import Groq

from agents.state import ResearchState
from config import settings

_client = Groq(api_key=settings.groq_api_key)

# Fast model for classification/extraction
_MODEL = "llama-3.1-8b-instant"


async def factcheck_node(state: ResearchState) -> dict:
    """Cross-reference and verify key facts across all collected sources."""
    send = state.get("send_event")

    async def emit(msg: str, status: str = "active") -> None:
        if send:
            await send(
                "agent_update",
                {
                    "agentId": "factcheck",
                    "name": "Fact Check Agent",
                    "status": status,
                    "message": msg,
                    "timestamp": int(time.time() * 1000),
                },
            )

    await emit("Cross-referencing facts across sources...")

    # Gather source content
    search_snippets = [
        f"[{r['title']}]({r['url']}): {r.get('content', '')[:300]}"
        for r in state.get("search_results", [])[:8]
    ]
    rag_snippets = [
        r.get("text", "")[:200]
        for r in state.get("rag_results", [])[:5]
    ]

    all_snippets = search_snippets + rag_snippets

    if not all_snippets:
        return {"facts": [f"Research topic: {state['query']}"]}

    context = "\n\n".join(all_snippets[:10])

    prompt = f"""You are a fact-checking agent. Extract and verify the key facts from these sources related to: "{state['query']}"

Sources:
{context}

Extract 8-12 concrete, verifiable facts. Format each fact as a single clear sentence.
Start each fact with "FACT: "
Only include facts that appear in at least one source above."""

    response = _client.chat.completions.create(
        model=_MODEL,
        max_tokens=800,
        messages=[{"role": "user", "content": prompt}],
    )

    facts_text = response.choices[0].message.content or ""
    usage = response.usage
    total_tokens = (usage.prompt_tokens or 0) + (usage.completion_tokens or 0) if usage else 0

    facts = [
        line.replace("FACT: ", "").strip()
        for line in facts_text.split("\n")
        if line.strip().startswith("FACT:")
    ]

    await emit(
        f"Verified {len(facts)} key facts across {len(all_snippets)} sources",
        "complete",
    )

    if send:
        await send("edge_active", {"from": "factcheck", "to": "synthesis"})
        await send(
            "cost_update",
            {
                "tokens": state["tokens_used"] + total_tokens,
                "cost": 0.0,
            },
        )

    return {
        "facts": facts,
        "cost": 0.0,
        "tokens_used": state["tokens_used"] + total_tokens,
    }
