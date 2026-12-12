"use client";

import type { LucideIcon } from "lucide-react";
import { useCountUp } from "@/hooks/useApi";
import { cn } from "@/lib/utils";

const accents = {
  primary: "bg-primary/10 text-primary",
  accent: "bg-accent/10 text-accent",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
};

/** Statistic tile with a count-up animation. */
export default function DashboardCard({
  label,
  value,
  suffix = "",
  icon: Icon,
  tone = "primary",
  hint,
  decimals = 0,
}: {
  label: string;
  value: number;
  suffix?: string;
  icon: LucideIcon;
  tone?: keyof typeof accents;
  hint?: string;
  decimals?: number;
}) {
  const n = useCountUp(value);
  return (
    <div className="group rounded-2xl border border-line bg-card p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">{label}</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums" aria-label={`${label}: ${value}${suffix}`}>
            {n.toFixed(decimals)}
            {suffix}
          </p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
        <div className={cn("rounded-xl p-2.5 transition-transform group-hover:scale-110", accents[tone])}>
          <Icon className="h-5 w-5" aria-hidden />
        </div>
      </div>
    </div>
  );
}
