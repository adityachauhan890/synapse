from __future__ import annotations

import asyncio

from tavily import TavilyClient

from config import settings

_client: TavilyClient | None = None


def get_tavily_client() -> TavilyClient:
    global _client
    if _client is None:
        _client = TavilyClient(api_key=settings.tavily_api_key)
    return _client


async def web_search(query: str, max_results: int = 6) -> list[dict]:
    """Perform an async web search via Tavily.

    Returns a list of dicts with keys: url, title, content, score.
    """
    try:
        client = get_tavily_client()
        loop = asyncio.get_event_loop()
        results = await loop.run_in_executor(
            None,
            lambda: client.search(query, max_results=max_results, search_depth="advanced"),
        )
        return [
            {
                "url": r.get("url", ""),
                "title": r.get("title", ""),
                "content": r.get("content", ""),
                "score": r.get("score", 0.0),
            }
            for r in results.get("results", [])
        ]
    except Exception:
        return []
