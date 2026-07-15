"use client";
import { useRef, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Citation } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import {
  FileText,
  ExternalLink,
  Clock,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  BookOpen,
} from "lucide-react";

interface ReportPanelProps {
  report: string;
  citations: Citation[];
  status: string;
  duration: number | null;
  query: string;
}

export function ReportPanel({
  report,
  citations,
  status,
  duration,
  query,
}: ReportPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [citationsExpanded, setCitationsExpanded] = useState(true);
  const isRunning = status === "running";
  const isComplete = status === "complete";

  // Auto-scroll while streaming
  useEffect(() => {
    if (isRunning && report) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [report, isRunning]);

  const handleCopy = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available
    }
  };

  return (
    <div className="w-[420px] flex flex-col min-h-0 bg-card/20 shrink-0">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-border/50 shrink-0">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Research Report</span>
          <AnimatePresence>
            {isRunning && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="inline-flex items-center gap-1.5 text-xs text-accent font-mono"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                Writing...
              </motion.span>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {isComplete && (
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-1 text-[10px] text-success font-mono bg-success/10 border border-success/20 rounded-full px-2 py-0.5"
              >
                <Check className="w-2.5 h-2.5" />
                Done
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {report && (
          <button
            onClick={handleCopy}
            title="Copy report"
            className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-success" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* ── Report Body ─────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0">
        {/* Empty loading state */}
        {!report && isRunning && (
          <div className="flex flex-col items-center justify-center h-40 gap-4">
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-2 h-2 rounded-full bg-accent/60"
                  animate={{ y: [-4, 4, -4] }}
                  transition={{
                    duration: 0.9,
                    repeat: Infinity,
                    delay: i * 0.18,
                    ease: "easeInOut",
                  }}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground/60 text-center max-w-[200px]">
              Agents are researching. Report will appear here as it streams in.
            </p>
          </div>
        )}

        {/* Idle/complete with no report */}
        {!report && !isRunning && (
          <div className="flex flex-col items-center justify-center h-40 gap-2 text-center">
            <BookOpen className="w-8 h-8 text-muted-foreground/20" />
            <p className="text-xs text-muted-foreground/40">
              Your research report will appear here
            </p>
          </div>
        )}

        {/* Streaming / complete report */}
        {report && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="prose max-w-none text-sm"
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {report}
            </ReactMarkdown>
            {/* Blinking cursor while streaming */}
            {isRunning && (
              <motion.span
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 0.8, repeat: Infinity }}
                className="inline-block w-0.5 h-4 bg-accent ml-0.5 align-text-bottom"
              />
            )}
            <div ref={bottomRef} />
          </motion.div>
        )}
      </div>

      {/* ── Citations ───────────────────────────────────────── */}
      <AnimatePresence initial={false}>
        {citations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="border-t border-border/50 shrink-0"
          >
            {/* Citations header */}
            <button
              onClick={() => setCitationsExpanded((v) => !v)}
              className="w-full flex items-center justify-between px-5 py-2.5 hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Sources
                </span>
                <span className="text-[10px] font-mono bg-muted rounded-full px-1.5 py-0.5 text-muted-foreground">
                  {citations.length}
                </span>
              </div>
              {citationsExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
              )}
            </button>

            <AnimatePresence>
              {citationsExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-3 space-y-0.5 max-h-44 overflow-y-auto">
                    {citations.map((c) => (
                      <motion.a
                        key={c.id}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-muted/40 transition-colors group"
                      >
                        <span className="text-[10px] font-mono text-accent font-bold mt-0.5 shrink-0 w-5 text-right">
                          [{c.id}]
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate text-foreground/80 group-hover:text-accent transition-colors leading-snug">
                            {c.title || c.url}
                          </p>
                          {c.snippet && (
                            <p className="text-[10px] text-muted-foreground/60 line-clamp-1 mt-0.5">
                              {c.snippet}
                            </p>
                          )}
                          <p className="text-[9px] text-muted-foreground/40 truncate mt-0.5">
                            {c.url}
                          </p>
                        </div>
                        <ExternalLink className="w-3 h-3 text-muted-foreground/30 shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </motion.a>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Completion Footer ───────────────────────────────── */}
      <AnimatePresence>
        {isComplete && duration !== null && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="border-t border-border/50 px-5 py-3 flex items-center justify-between shrink-0"
          >
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3 h-3" />
                <span className="font-mono">{formatDuration(duration)}</span>
              </div>
              <span className="text-border">·</span>
              <span>{citations.length} sources</span>
            </div>
            <span className="text-[10px] text-success/60 font-mono">
              research complete
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
