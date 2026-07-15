"use client";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useResearch } from "@/hooks/useResearch";
import { Sidebar } from "@/components/Sidebar";
import { AgentGraph } from "@/components/AgentGraph";
import { ReportPanel } from "@/components/ReportPanel";
import { QueryInput } from "@/components/QueryInput";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CostMeter } from "@/components/CostMeter";
import { Zap, Cpu, Globe, BookOpen } from "lucide-react";

const SUGGESTED_QUERIES = [
  "What are the latest breakthroughs in LLM efficiency and inference optimization?",
  "Analyze the competitive landscape of AI coding assistants in 2025",
  "What is the current state of quantum computing and its timeline to practical applications?",
  "Compare microservices vs monolithic architecture for high-scale systems",
];

const FEATURE_PILLS = [
  { icon: Cpu, label: "6 Specialized AI Agents" },
  { icon: Globe, label: "Real-time Web Search" },
  { icon: BookOpen, label: "RAG + Knowledge Base" },
];

export default function Home() {
  const { state, startResearch, reset } = useResearch();
  const router = useRouter();
  const isActive = state.status !== "idle";

  const handleSelectSession = (id: string) => {
    router.push(`/research/${id}`);
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Left Sidebar */}
      <Sidebar
        onSelectSession={handleSelectSession}
        onNewResearch={reset}
        currentSessionId={state.sessionId}
      />

      {/* Main Content */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Top Bar */}
        <header className="flex items-center justify-between px-6 py-3.5 border-b border-border/50 bg-background/80 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center shadow-[0_0_12px_hsl(var(--accent)/0.4)]">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-sm tracking-tight">Synapse</span>
            <AnimatePresence>
              {isActive && (
                <motion.div
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  className="flex items-center gap-1.5 ml-1"
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full ${
                      state.status === "running"
                        ? "bg-accent animate-pulse"
                        : state.status === "complete"
                        ? "bg-success"
                        : "bg-destructive"
                    }`}
                  />
                  <span className="text-xs text-muted-foreground font-mono">
                    {state.status === "running"
                      ? "Researching..."
                      : state.status === "complete"
                      ? "Complete"
                      : "Error"}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="flex items-center gap-3">
            <AnimatePresence>
              {isActive && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <CostMeter cost={state.cost} tokens={state.tokens} />
                </motion.div>
              )}
            </AnimatePresence>
            <ThemeToggle />
          </div>
        </header>

        {/* Body */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <AnimatePresence mode="wait">
            {!isActive ? (
              /* IDLE STATE — Hero */
              <motion.div
                key="hero"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                className="flex-1 flex flex-col items-center justify-center px-8 py-16 overflow-y-auto"
              >
                {/* Hero content */}
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05, duration: 0.5 }}
                  className="text-center mb-10 max-w-2xl"
                >
                  {/* Feature pills */}
                  <div className="flex items-center justify-center gap-2 mb-8 flex-wrap">
                    {FEATURE_PILLS.map(({ icon: Icon, label }) => (
                      <div
                        key={label}
                        className="inline-flex items-center gap-1.5 bg-accent/8 border border-accent/15 rounded-full px-3 py-1 text-xs text-accent/80 font-medium"
                      >
                        <Icon className="w-3 h-3" />
                        {label}
                      </div>
                    ))}
                  </div>

                  <h1 className="text-5xl font-bold tracking-tight mb-5 leading-tight">
                    <span className="bg-gradient-to-b from-foreground via-foreground to-foreground/50 bg-clip-text text-transparent">
                      Research at the speed
                      <br />
                      of thought
                    </span>
                  </h1>
                  <p className="text-muted-foreground text-lg leading-relaxed max-w-xl mx-auto">
                    Multi-agent AI system that autonomously searches the web,
                    retrieves documents, cross-references facts, and synthesizes
                    comprehensive research reports.
                  </p>
                </motion.div>

                {/* Query input */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, duration: 0.4 }}
                  className="w-full max-w-2xl mb-8"
                >
                  <QueryInput
                    onSubmit={startResearch}
                    isLoading={false}
                    placeholder="Ask anything — LLM trends, competitor analysis, technical deep-dives..."
                  />
                </motion.div>

                {/* Suggested queries */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.4 }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl w-full"
                >
                  <p className="col-span-full text-[11px] text-muted-foreground/50 font-medium uppercase tracking-wider mb-1">
                    Try an example
                  </p>
                  {SUGGESTED_QUERIES.map((q, i) => (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.35 + i * 0.06 }}
                      onClick={() => startResearch(q)}
                      className="text-left px-4 py-3 rounded-xl border border-border bg-card/50 hover:border-accent/40 hover:bg-accent/5 transition-all duration-200 text-sm text-muted-foreground hover:text-foreground group"
                    >
                      <span className="text-accent/40 group-hover:text-accent/80 mr-2 font-mono transition-colors">
                        →
                      </span>
                      {q}
                    </motion.button>
                  ))}
                </motion.div>

                {/* Bottom attribution */}
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="mt-12 text-[11px] text-muted-foreground/30 text-center"
                >
                  Powered by Groq · LangGraph · Tavily · Qdrant
                </motion.p>
              </motion.div>
            ) : (
              /* ACTIVE STATE — Three panel layout */
              <motion.div
                key="active"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="flex flex-1 min-h-0 overflow-hidden"
              >
                {/* Center: Agent Graph + Query Input */}
                <div className="flex flex-col flex-1 min-w-0 min-h-0 border-r border-border/50">
                  {/* Agent graph — fills remaining space */}
                  <div className="flex-1 min-h-0 relative">
                    <AgentGraph
                      agents={state.agents}
                      activeEdge={state.activeEdge}
                    />

                    {/* Query chip at top of graph */}
                    {state.query && (
                      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
                        <div className="bg-card/90 backdrop-blur-sm border border-border rounded-full px-4 py-1.5 text-xs text-muted-foreground max-w-md truncate shadow-lg">
                          <span className="text-accent font-mono mr-1.5">?</span>
                          {state.query}
                        </div>
                      </div>
                    )}

                    {/* Error overlay */}
                    {state.status === "error" && state.error && (
                      <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm">
                        <div className="bg-card border border-destructive/30 rounded-2xl px-6 py-5 max-w-sm text-center shadow-xl">
                          <p className="text-destructive font-semibold mb-1 text-sm">
                            Research Error
                          </p>
                          <p className="text-muted-foreground text-xs">{state.error}</p>
                          <button
                            onClick={reset}
                            className="mt-4 px-4 py-1.5 rounded-lg bg-muted hover:bg-muted/70 text-xs font-medium transition-colors"
                          >
                            Start over
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Query input at bottom */}
                  <div className="border-t border-border/50 p-4 shrink-0">
                    <QueryInput
                      onSubmit={startResearch}
                      isLoading={state.status === "running"}
                      placeholder="Ask a follow-up question or start a new research..."
                    />
                  </div>
                </div>

                {/* Right: Report Panel */}
                <ReportPanel
                  report={state.report}
                  citations={state.citations}
                  status={state.status}
                  duration={state.duration}
                  query={state.query}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
