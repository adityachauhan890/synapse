from __future__ import annotations

import json
import time

from groq import Groq

from agents.state import ResearchState, Task
from config import settings

_client = Groq(api_key=settings.groq_api_key)

# Fast, cheap model for planning (classification task)
_MODEL = "llama-3.1-8b-instant"


async def planner_node(state: ResearchState) -> dict:
    """Decompose the research query into 3-5 targeted subtasks."""
    send = state.get("send_event")

    async def emit(msg: str, status: str = "active") -> None:
        if send:
            await send(
                "agent_update",
                {
                    "agentId": "planner",
                    "name": "Planner Agent",
                    "status": status,
                    "message": msg,
                    "timestamp": int(time.time() * 1000),
                },
            )

    await emit("Analyzing query and decomposing into research subtasks...")

    prompt = f"""You are a research planning agent. Given a research query, decompose it into 3-5 specific subtasks.

Query: {state['query']}

Return ONLY valid JSON array of tasks, no explanation:
[
  {{"id": "t1", "type": "search", "query": "specific search query 1"}},
  {{"id": "t2", "type": "search", "query": "specific search query 2"}},
  {{"id": "t3", "type": "rag", "query": "specific rag query"}}
]

Types: "search" for web search, "rag" for document retrieval, "both" for both.
Make queries specific and diverse to get comprehensive information."""

    response = _client.chat.completions.create(
        model=_MODEL,
        max_tokens=512,
        messages=[{"role": "user", "content": prompt}],
    )

    content = response.choices[0].message.content or ""
    usage = response.usage

    # Robustly extract JSON array from the response
    start = content.find("[")
    end = content.rfind("]") + 1
    tasks: list[Task] = []
    if start >= 0 and end > start:
        try:
            tasks = json.loads(content[start:end])
        except (json.JSONDecodeError, ValueError):
            tasks = [{"id": "t1", "type": "search", "query": state["query"]}]
    else:
        tasks = [{"id": "t1", "type": "search", "query": state["query"]}]

    await emit(f"Created {len(tasks)} research subtasks")
    await emit(f"Planning complete — {len(tasks)} subtasks queued", "complete")

    total_tokens = (usage.prompt_tokens or 0) + (usage.completion_tokens or 0) if usage else 0

    if send:
        await send("edge_active", {"from": "planner", "to": "search"})
        await send(
            "cost_update",
            {
                "tokens": state["tokens_used"] + total_tokens,
                "cost": 0.0,  # Groq free tier
            },
        )

    return {
        "tasks": tasks,
        "cost": 0.0,
        "tokens_used": state["tokens_used"] + total_tokens,
    }
