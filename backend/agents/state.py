from __future__ import annotations

import operator
from typing import Annotated, Callable, List, Optional, TypedDict


class Task(TypedDict):
    id: str
    type: str  # 'search' | 'rag' | 'both'
    query: str


class SearchResult(TypedDict):
    url: str
    title: str
    content: str
    score: float


class Citation(TypedDict):
    id: int
    url: str
    title: str
    snippet: str


class ResearchState(TypedDict):
    session_id: str
    query: str
    tasks: List[Task]
    # These fields use operator.add so LangGraph merges parallel node outputs
    search_results: Annotated[List[SearchResult], operator.add]
    rag_results: Annotated[List[dict], operator.add]
    facts: Annotated[List[str], operator.add]
    citations: List[Citation]
    report: str
    cost: float
    tokens_used: int
    status: str
    error: Optional[str]
    # Callable injected at runtime — not serialisable, never persisted
    send_event: Optional[Callable]
