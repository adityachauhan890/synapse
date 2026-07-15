export type AgentStatus = "idle" | "active" | "complete" | "error";

export interface AgentState {
  id: string;
  name: string;
  status: AgentStatus;
  message: string;
  timestamp?: number;
}

export interface Citation {
  id: number;
  url: string;
  title: string;
  snippet: string;
}

export interface ResearchSession {
  id: string;
  query: string;
  status: "pending" | "running" | "complete" | "error";
  report: string;
  citations: Citation[];
  cost: number;
  tokens: number;
  duration?: number;
  createdAt: string;
}

export type WSMessage =
  | { type: "session_started"; data: { sessionId: string; query: string } }
  | { type: "agent_update"; data: AgentState & { agentId: string } }
  | { type: "edge_active"; data: { from: string; to: string } }
  | { type: "report_chunk"; data: { content: string } }
  | { type: "citation_added"; data: Citation }
  | { type: "cost_update"; data: { tokens: number; cost: number } }
  | {
      type: "research_complete";
      data: {
        duration: number;
        totalCost: number;
        reportMarkdown: string;
        citations: Citation[];
      };
    }
  | { type: "error"; data: { message: string; agentId?: string } };

export const AGENT_NODES = [
  {
    id: "planner",
    label: "Planner",
    icon: "🧠",
    description: "Decomposes query into subtasks",
  },
  {
    id: "search",
    label: "Web Search",
    icon: "🔍",
    description: "Searches web with Tavily",
  },
  {
    id: "rag",
    label: "Knowledge Base",
    icon: "📚",
    description: "Hybrid BM25 + semantic retrieval",
  },
  {
    id: "factcheck",
    label: "Fact Check",
    icon: "✅",
    description: "Cross-references sources",
  },
  {
    id: "synthesis",
    label: "Synthesis",
    icon: "✍️",
    description: "Writes the research report",
  },
  {
    id: "citation",
    label: "Citations",
    icon: "📎",
    description: "Formats references",
  },
] as const;
