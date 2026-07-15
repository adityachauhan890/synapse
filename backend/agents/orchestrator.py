from __future__ import annotations

import time

from langgraph.graph import END, StateGraph

from agents.citation import citation_node
from agents.factcheck import factcheck_node
from agents.planner import planner_node
from agents.rag_agent import rag_node
from agents.search import search_node
from agents.state import ResearchState
from agents.synthesis import synthesis_node


def build_graph():
    """Construct and compile the LangGraph research pipeline."""
    graph = StateGraph(ResearchState)

    graph.add_node("planner", planner_node)
    graph.add_node("search", search_node)
    graph.add_node("rag", rag_node)
    graph.add_node("factcheck", factcheck_node)
    graph.add_node("synthesis", synthesis_node)
    graph.add_node("citation", citation_node)

    graph.set_entry_point("planner")
    graph.add_edge("planner", "search")
    graph.add_edge("search", "rag")
    graph.add_edge("rag", "factcheck")
    graph.add_edge("factcheck", "synthesis")
    graph.add_edge("synthesis", "citation")
    graph.add_edge("citation", END)

    return graph.compile()


# Module-level singleton — compiled once at import time
_graph = build_graph()


async def run_research(session_id: str, query: str, send_event) -> dict:
    """Run the full research pipeline and return the final state dict."""
    start_time = time.time()

    initial_state: ResearchState = {
        "session_id": session_id,
        "query": query,
        "tasks": [],
        "search_results": [],
        "rag_results": [],
        "facts": [],
        "citations": [],
        "report": "",
        "cost": 0.0,
        "tokens_used": 0,
        "status": "running",
        "error": None,
        "send_event": send_event,
    }

    result: dict = await _graph.ainvoke(initial_state)
    result["duration"] = time.time() - start_time
    return result
