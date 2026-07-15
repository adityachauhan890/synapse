"use client";
import { useState, useCallback, useRef } from "react";
import { AgentState, Citation, WSMessage, AGENT_NODES } from "@/lib/types";
import { createResearchSession, connectWebSocket } from "@/lib/websocket";

const INITIAL_AGENTS: AgentState[] = AGENT_NODES.map((n) => ({
  id: n.id,
  name: n.label,
  status: "idle",
  message: "",
  timestamp: Date.now(),
}));

export interface ResearchState {
  sessionId: string | null;
  query: string;
  agents: AgentState[];
  activeEdge: { from: string; to: string } | null;
  report: string;
  citations: Citation[];
  cost: number;
  tokens: number;
  status: "idle" | "running" | "complete" | "error";
  error: string | null;
  duration: number | null;
}

const INITIAL_STATE: ResearchState = {
  sessionId: null,
  query: "",
  agents: INITIAL_AGENTS,
  activeEdge: null,
  report: "",
  citations: [],
  cost: 0,
  tokens: 0,
  status: "idle",
  error: null,
  duration: null,
};

export function useResearch() {
  const [state, setState] = useState<ResearchState>(INITIAL_STATE);
  const wsRef = useRef<WebSocket | null>(null);

  const startResearch = useCallback(async (query: string) => {
    // Close any existing connection
    wsRef.current?.close();

    setState({
      ...INITIAL_STATE,
      query,
      agents: INITIAL_AGENTS.map((a) => ({ ...a, timestamp: Date.now() })),
      status: "running",
    });

    try {
      const sessionId = await createResearchSession(query);
      setState((prev) => ({ ...prev, sessionId }));

      const ws = connectWebSocket(
        sessionId,
        (msg: WSMessage) => {
          switch (msg.type) {
            case "session_started":
              // Session confirmed
              break;

            case "agent_update":
              setState((prev) => ({
                ...prev,
                agents: prev.agents.map((a) =>
                  a.id === msg.data.agentId
                    ? {
                        ...a,
                        status: msg.data.status,
                        message: msg.data.message,
                        name: msg.data.name,
                        timestamp: msg.data.timestamp,
                      }
                    : a
                ),
              }));
              break;

            case "edge_active":
              setState((prev) => ({
                ...prev,
                activeEdge: { from: msg.data.from, to: msg.data.to },
              }));
              break;

            case "report_chunk":
              setState((prev) => ({
                ...prev,
                report: prev.report + msg.data.content,
              }));
              break;

            case "citation_added":
              setState((prev) => ({
                ...prev,
                citations: [...prev.citations, msg.data],
              }));
              break;

            case "cost_update":
              setState((prev) => ({
                ...prev,
                cost: msg.data.cost,
                tokens: msg.data.tokens,
              }));
              break;

            case "research_complete":
              setState((prev) => ({
                ...prev,
                status: "complete",
                report: msg.data.reportMarkdown || prev.report,
                citations: msg.data.citations || prev.citations,
                cost: msg.data.totalCost,
                duration: msg.data.duration,
              }));
              break;

            case "error":
              setState((prev) => ({
                ...prev,
                status: "error",
                error: msg.data.message,
              }));
              break;
          }
        },
        () => {
          setState((prev) => {
            if (prev.status === "running") {
              return { ...prev, status: "error", error: "Connection lost" };
            }
            return prev;
          });
        }
      );
      wsRef.current = ws;
    } catch {
      setState((prev) => ({
        ...prev,
        status: "error",
        error: "Failed to start research",
      }));
    }
  }, []);

  const reset = useCallback(() => {
    wsRef.current?.close();
    wsRef.current = null;
    setState({
      ...INITIAL_STATE,
      agents: INITIAL_AGENTS.map((a) => ({ ...a, timestamp: Date.now() })),
    });
  }, []);

  return { state, startResearch, reset };
}
