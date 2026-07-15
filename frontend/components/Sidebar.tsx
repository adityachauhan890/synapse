"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, MessageSquare, Zap, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { fetchSessions } from "@/lib/websocket";
import { formatDistanceToNow } from "date-fns";

interface SessionRecord {
  id: string;
  query: string;
  status: "pending" | "running" | "complete" | "error";
  created_at?: string;
  createdAt?: string;
}

interface SidebarProps {
  onNewResearch: () => void;
  onSelectSession: (id: string) => void;
  currentSessionId: string | null;
}

export function Sidebar({
  onNewResearch,
  onSelectSession,
  currentSessionId,
}: SidebarProps) {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const data = await fetchSessions();
      if (mounted) {
        setSessions(data as SessionRecord[]);
        setLoading(false);
      }
    };

    load();
    const interval = setInterval(load, 5000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const statusDot = (status: SessionRecord["status"]) => {
    const classes: Record<string, string> = {
      complete: "bg-success",
      running: "bg-accent animate-pulse",
      error: "bg-destructive",
      pending: "bg-muted-foreground/50",
    };
    return (
      <span
        className={cn(
          "inline-block w-1.5 h-1.5 rounded-full shrink-0",
          classes[status] ?? "bg-muted-foreground/50"
        )}
      />
    );
  };

  const formatTime = (session: SessionRecord) => {
    const raw = session.created_at || session.createdAt;
    if (!raw) return "just now";
    try {
      return formatDistanceToNow(new Date(raw), { addSuffix: true });
    } catch {
      return "recently";
    }
  };

  return (
    <aside className="w-64 flex flex-col border-r border-border/50 bg-card/20 shrink-0">
      {/* ── Logo ────────────────────────────────────── */}
      <div className="px-4 py-5 border-b border-border/50">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-accent to-indigo-600 flex items-center justify-center shadow-[0_0_12px_hsl(var(--accent)/0.3)]">
            <Zap className="w-3.5 h-3.5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight leading-none">
              Synapse
            </p>
            <p className="text-[10px] text-muted-foreground/60 mt-0.5">
              AI Research Platform
            </p>
          </div>
        </div>
      </div>

      {/* ── New Research Button ──────────────────────── */}
      <div className="px-3 pt-4 pb-2 shrink-0">
        <button
          onClick={onNewResearch}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-dashed border-border hover:border-accent/40 hover:bg-accent/5 text-sm text-muted-foreground hover:text-foreground transition-all duration-200 group"
        >
          <div className="w-5 h-5 rounded-md bg-muted group-hover:bg-accent/10 flex items-center justify-center transition-colors">
            <Plus className="w-3 h-3" />
          </div>
          <span className="font-medium text-xs">New Research</span>
        </button>
      </div>

      {/* ── Sessions ────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-3 py-2 min-h-0">
        {sessions.length > 0 && (
          <div className="flex items-center gap-2 px-2 mb-2">
            <Clock className="w-3 h-3 text-muted-foreground/40" />
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground/40 font-semibold">
              History
            </p>
          </div>
        )}

        {loading && sessions.length === 0 && (
          <div className="space-y-1.5 px-1">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 rounded-xl bg-muted/30 animate-pulse"
                style={{ opacity: 1 - i * 0.2 }}
              />
            ))}
          </div>
        )}

        <AnimatePresence initial={false}>
          <div className="space-y-0.5">
            {sessions.map((session, idx) => (
              <motion.button
                key={session.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04 }}
                onClick={() => onSelectSession(session.id)}
                className={cn(
                  "w-full text-left px-3 py-2.5 rounded-xl transition-all duration-150 group",
                  currentSessionId === session.id
                    ? "bg-accent/10 border border-accent/20"
                    : "hover:bg-muted/40 border border-transparent"
                )}
              >
                <div className="flex items-start gap-2">
                  <MessageSquare
                    className={cn(
                      "w-3.5 h-3.5 mt-0.5 shrink-0 transition-colors",
                      currentSessionId === session.id
                        ? "text-accent"
                        : "text-muted-foreground/50 group-hover:text-muted-foreground"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-xs font-medium leading-snug line-clamp-2 transition-colors",
                        currentSessionId === session.id
                          ? "text-foreground"
                          : "text-foreground/70 group-hover:text-foreground"
                      )}
                    >
                      {session.query}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      {statusDot(session.status)}
                      <span className="text-[10px] text-muted-foreground/50 font-mono">
                        {formatTime(session)}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </AnimatePresence>

        {!loading && sessions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 gap-2 text-center px-4">
            <div className="w-10 h-10 rounded-xl bg-muted/50 flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-muted-foreground/30" />
            </div>
            <p className="text-xs text-muted-foreground/40 leading-relaxed">
              No research sessions yet. Start your first query above.
            </p>
          </div>
        )}
      </div>

      {/* ── Footer ──────────────────────────────────── */}
      <div className="px-4 py-3.5 border-t border-border/50 shrink-0">
        <p className="text-[9px] text-muted-foreground/25 text-center font-mono leading-relaxed">
          Groq · LangGraph · Tavily · Qdrant
        </p>
      </div>
    </aside>
  );
}
