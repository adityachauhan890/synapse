"use client";
import { motion } from "framer-motion";
import { formatCost, formatTokens } from "@/lib/utils";
import { Coins } from "lucide-react";

interface CostMeterProps {
  cost: number;
  tokens: number;
}

export function CostMeter({ cost, tokens }: CostMeterProps) {
  return (
    <motion.div
      layout
      className="flex items-center gap-2 bg-muted/60 border border-border/60 rounded-full px-3 py-1.5 backdrop-blur-sm"
    >
      <Coins className="w-3 h-3 text-muted-foreground/60 shrink-0" />
      <span className="text-xs font-mono text-muted-foreground tabular-nums">
        {formatTokens(tokens)}
        <span className="text-muted-foreground/40">t</span>
      </span>
      <span className="text-border text-xs">·</span>
      <motion.span
        key={cost}
        initial={{ opacity: 0.6 }}
        animate={{ opacity: 1 }}
        className="text-xs font-mono font-semibold text-foreground tabular-nums"
      >
        {formatCost(cost)}
      </motion.span>
    </motion.div>
  );
}
