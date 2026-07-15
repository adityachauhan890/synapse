"use client";
import { useState, useRef, useEffect } from "react";
import { Send, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface QueryInputProps {
  onSubmit: (query: string) => void;
  isLoading?: boolean;
  placeholder?: string;
}

export function QueryInput({
  onSubmit,
  isLoading = false,
  placeholder,
}: QueryInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [value]);

  const handleSubmit = () => {
    const q = value.trim();
    if (!q || isLoading) return;
    onSubmit(q);
    setValue("");
    // Reset height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const canSubmit = value.trim().length > 0 && !isLoading;

  return (
    <div
      className={cn(
        "relative flex items-end gap-2 bg-card border rounded-2xl px-4 py-3 transition-all duration-200",
        "focus-within:border-accent/50 focus-within:shadow-[0_0_0_3px_hsl(var(--accent)/0.08)]",
        isLoading ? "border-border/50" : "border-border"
      )}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={
          placeholder ??
          "Ask anything — LLM trends, competitor analysis, technical deep-dives..."
        }
        rows={1}
        disabled={isLoading}
        className="flex-1 bg-transparent text-sm resize-none outline-none placeholder:text-muted-foreground/50 overflow-y-auto disabled:opacity-40 leading-relaxed"
        style={{ minHeight: "24px", maxHeight: "128px" }}
      />

      <div className="flex items-center gap-2 shrink-0 pb-0.5">
        {/* Keyboard hint */}
        <span className="text-[10px] text-muted-foreground/30 font-mono hidden sm:flex items-center gap-0.5">
          <kbd className="px-1 py-0.5 rounded bg-muted/50 text-[9px]">⌘</kbd>
          <kbd className="px-1 py-0.5 rounded bg-muted/50 text-[9px]">↵</kbd>
        </span>

        {/* Submit button */}
        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          aria-label="Submit query"
          className={cn(
            "w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 shrink-0",
            canSubmit
              ? "bg-accent text-white hover:bg-accent/85 shadow-[0_2px_8px_hsl(var(--accent)/0.4)]"
              : "bg-muted text-muted-foreground/40 cursor-not-allowed"
          )}
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}
