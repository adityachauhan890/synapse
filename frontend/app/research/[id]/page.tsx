import { fetchSession } from "@/lib/websocket";
import { Citation } from "@/lib/types";
import { formatDuration, formatCost } from "@/lib/utils";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Clock, DollarSign, FileText } from "lucide-react";
import { ReportViewer } from "./ReportViewer";

interface SessionData {
  id: string;
  query: string;
  status: string;
  report?: string;
  citations?: Citation[];
  cost?: number;
  tokens?: number;
  duration?: number;
  created_at?: string;
  createdAt?: string;
}

interface PageProps {
  params: { id: string };
}

export default async function ResearchSessionPage({ params }: PageProps) {
  const session = (await fetchSession(params.id)) as SessionData | null;

  if (!session) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6 text-muted-foreground/40" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">Session not found</h1>
            <p className="text-sm text-muted-foreground mt-1">
              This research session doesn&apos;t exist or has been removed.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-accent hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Synapse
          </Link>
        </div>
      </div>
    );
  }

  const createdAt = session.created_at || session.createdAt;

  return (
    <div className="min-h-screen bg-background">
      {/* Top nav */}
      <nav className="sticky top-0 z-10 border-b border-border/50 bg-background/80 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Synapse
          </Link>

          {/* Status pill */}
          <div className="flex items-center gap-2">
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                session.status === "complete"
                  ? "bg-success"
                  : session.status === "running"
                  ? "bg-accent animate-pulse"
                  : session.status === "error"
                  ? "bg-destructive"
                  : "bg-muted-foreground"
              }`}
            />
            <span className="text-xs font-mono text-muted-foreground capitalize">
              {session.status}
            </span>
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-6 py-10">
        {/* Query header */}
        <div className="mb-8">
          <div className="flex items-start gap-3 mb-4">
            <span className="text-accent font-mono text-sm font-bold mt-1">?</span>
            <h1 className="text-2xl font-bold tracking-tight leading-tight">
              {session.query}
            </h1>
          </div>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            {session.duration !== undefined && session.duration !== null && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span className="font-mono">{formatDuration(session.duration)}</span>
              </div>
            )}
            {session.cost !== undefined && (
              <div className="flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5" />
                <span className="font-mono">{formatCost(session.cost)}</span>
              </div>
            )}
            {session.citations && (
              <div className="flex items-center gap-1.5">
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{session.citations.length} sources</span>
              </div>
            )}
            {createdAt && (
              <span className="text-muted-foreground/50">
                {new Date(createdAt).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-8">
          {/* Report */}
          <div>
            {session.report ? (
              <ReportViewer report={session.report} />
            ) : (
              <div className="flex flex-col items-center justify-center py-16 gap-3 border border-dashed border-border rounded-2xl">
                <FileText className="w-8 h-8 text-muted-foreground/20" />
                <p className="text-sm text-muted-foreground/50">
                  {session.status === "running"
                    ? "Research is still in progress..."
                    : "No report available"}
                </p>
              </div>
            )}
          </div>

          {/* Citations sidebar */}
          {session.citations && session.citations.length > 0 && (
            <aside className="space-y-3">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Sources ({session.citations.length})
              </h2>
              <div className="space-y-2">
                {session.citations.map((c) => (
                  <a
                    key={c.id}
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2 p-3 rounded-xl border border-border bg-card hover:border-accent/30 hover:bg-accent/5 transition-all group"
                  >
                    <span className="text-[10px] font-mono text-accent font-bold mt-0.5 shrink-0">
                      [{c.id}]
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate text-foreground/80 group-hover:text-accent transition-colors">
                        {c.title || c.url}
                      </p>
                      {c.snippet && (
                        <p className="text-[10px] text-muted-foreground/60 mt-0.5 line-clamp-2">
                          {c.snippet}
                        </p>
                      )}
                    </div>
                    <ExternalLink className="w-3 h-3 text-muted-foreground/30 shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ))}
              </div>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}
