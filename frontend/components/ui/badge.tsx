import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "success" | "destructive" | "outline" | "active";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variants: Record<string, string> = {
    default: "bg-accent/10 text-accent border-accent/20",
    success: "bg-success/10 text-success border-success/20",
    destructive: "bg-destructive/10 text-destructive border-destructive/20",
    outline: "border-border text-muted-foreground bg-transparent",
    active:
      "bg-accent text-accent-foreground border-accent shadow-[0_0_8px_hsl(var(--accent)/0.4)]",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide transition-colors",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
