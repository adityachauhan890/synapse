"use client";
import { useEffect, useCallback } from "react";
import ReactFlow, {
  Node,
  Edge,
  Background,
  BackgroundVariant,
  Handle,
  Position,
  NodeProps,
  useNodesState,
  useEdgesState,
  MarkerType,
} from "reactflow";
import "reactflow/dist/style.css";
import { AgentState } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CheckCircle, AlertCircle, Loader2, Circle } from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Custom AgentNode component
// ─────────────────────────────────────────────────────────────────────────────

interface AgentNodeData extends AgentState {
  icon: string;
  description: string;
}

function AgentNode({ data }: NodeProps<AgentNodeData>) {
  const { name, icon, status, message } = data;

  const containerClass = {
    idle: "border-border/60 bg-card",
    active:
      "border-accent bg-card shadow-[0_0_24px_hsl(var(--accent)/0.25)] agent-node-active",
    complete:
      "border-success/60 bg-card shadow-[0_0_14px_hsl(var(--success)/0.15)] agent-node-complete",
    error: "border-destructive/60 bg-card",
  }[status] ?? "border-border bg-card";

  const StatusIcon = () => {
    if (status === "idle")
      return <Circle className="w-3 h-3 text-muted-foreground/50" />;
    if (status === "active")
      return <Loader2 className="w-3 h-3 text-accent animate-spin" />;
    if (status === "complete")
      return <CheckCircle className="w-3 h-3 text-success" />;
    if (status === "error")
      return <AlertCircle className="w-3 h-3 text-destructive" />;
    return null;
  };

  return (
    <div
      className={cn(
        "border-2 rounded-xl px-4 py-3 min-w-[170px] max-w-[200px] transition-all duration-300 select-none",
        containerClass
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          background: "hsl(var(--border))",
          border: "1px solid hsl(var(--border))",
          width: 8,
          height: 8,
        }}
      />

      {/* Icon + Name row */}
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-xl leading-none" aria-hidden>
          {icon}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-foreground truncate leading-none">
              {name}
            </span>
            <span className="shrink-0">
              <StatusIcon />
            </span>
          </div>
          <span
            className={cn(
              "text-[9px] font-mono uppercase tracking-wider leading-none mt-0.5 block",
              {
                idle: "text-muted-foreground/40",
                active: "text-accent",
                complete: "text-success",
                error: "text-destructive",
              }[status]
            )}
          >
            {status}
          </span>
        </div>
      </div>

      {/* Message */}
      {message ? (
        <p className="text-[10px] text-muted-foreground truncate font-mono leading-tight border-t border-border/40 pt-1.5 mt-1">
          {message}
        </p>
      ) : (
        <p className="text-[10px] text-muted-foreground/30 font-mono leading-tight border-t border-border/40 pt-1.5 mt-1">
          {data.description}
        </p>
      )}

      <Handle
        type="source"
        position={Position.Right}
        style={{
          background: "hsl(var(--border))",
          border: "1px solid hsl(var(--border))",
          width: 8,
          height: 8,
        }}
      />
    </div>
  );
}

const nodeTypes = { agentNode: AgentNode };

// ─────────────────────────────────────────────────────────────────────────────
// Graph layout constants
// ─────────────────────────────────────────────────────────────────────────────

const AGENT_META: Record<
  string,
  { x: number; y: number; icon: string; description: string }
> = {
  planner: {
    x: 40,
    y: 130,
    icon: "🧠",
    description: "Decomposes query into subtasks",
  },
  search: {
    x: 280,
    y: 50,
    icon: "🔍",
    description: "Searches web with Tavily",
  },
  rag: {
    x: 280,
    y: 220,
    icon: "📚",
    description: "Hybrid BM25 + semantic retrieval",
  },
  factcheck: {
    x: 520,
    y: 130,
    icon: "✅",
    description: "Cross-references sources",
  },
  synthesis: {
    x: 760,
    y: 130,
    icon: "✍️",
    description: "Writes the research report",
  },
  citation: {
    x: 1000,
    y: 130,
    icon: "📎",
    description: "Formats references",
  },
};

const EDGE_CONNECTIONS = [
  { id: "e-planner-search", source: "planner", target: "search" },
  { id: "e-planner-rag", source: "planner", target: "rag" },
  { id: "e-search-factcheck", source: "search", target: "factcheck" },
  { id: "e-rag-factcheck", source: "rag", target: "factcheck" },
  { id: "e-factcheck-synthesis", source: "factcheck", target: "synthesis" },
  { id: "e-synthesis-citation", source: "synthesis", target: "citation" },
];

// ─────────────────────────────────────────────────────────────────────────────
// AgentGraph
// ─────────────────────────────────────────────────────────────────────────────

interface AgentGraphProps {
  agents: AgentState[];
  activeEdge: { from: string; to: string } | null;
}

function buildNodes(agents: AgentState[]): Node[] {
  return agents.map((agent) => {
    const meta = AGENT_META[agent.id] ?? { x: 0, y: 0, icon: "🤖", description: "" };
    return {
      id: agent.id,
      type: "agentNode",
      position: { x: meta.x, y: meta.y },
      draggable: false,
      selectable: false,
      data: {
        ...agent,
        icon: meta.icon,
        description: meta.description,
      } as AgentNodeData,
    };
  });
}

function buildEdges(
  activeEdge: { from: string; to: string } | null
): Edge[] {
  return EDGE_CONNECTIONS.map((e) => {
    const isActive =
      activeEdge && e.source === activeEdge.from && e.target === activeEdge.to;
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      type: "smoothstep",
      animated: !!isActive,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: isActive ? "hsl(239 84% 67%)" : "hsl(0 0% 20%)",
        width: 14,
        height: 14,
      },
      style: {
        stroke: isActive ? "hsl(239 84% 67%)" : "hsl(0 0% 18%)",
        strokeWidth: isActive ? 2 : 1.5,
        transition: "stroke 0.3s ease, stroke-width 0.3s ease",
      },
    };
  });
}

export function AgentGraph({ agents, activeEdge }: AgentGraphProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(buildNodes(agents));
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    buildEdges(activeEdge)
  );

  // Sync agent state → nodes
  useEffect(() => {
    setNodes((prev) =>
      prev.map((node) => {
        const agent = agents.find((a) => a.id === node.id);
        if (!agent) return node;
        const meta = AGENT_META[node.id];
        return {
          ...node,
          data: {
            ...agent,
            icon: meta?.icon ?? "🤖",
            description: meta?.description ?? "",
          } as AgentNodeData,
        };
      })
    );
  }, [agents, setNodes]);

  // Sync active edge
  useEffect(() => {
    setEdges(buildEdges(activeEdge));
  }, [activeEdge, setEdges]);

  const onInit = useCallback(
    (instance: { fitView: (opts: unknown) => void }) => {
      instance.fitView({ padding: 0.3, duration: 300 });
    },
    []
  );

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        proOptions={{ hideAttribution: true }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnScroll={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        panOnDrag={false}
        onInit={onInit}
        style={{ background: "transparent" }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
          color="hsl(0 0% 14%)"
        />
      </ReactFlow>
    </div>
  );
}
