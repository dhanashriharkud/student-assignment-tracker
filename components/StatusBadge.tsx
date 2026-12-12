"use client";

import { CheckCircle2, Clock, FileCheck2, AlertCircle, Timer } from "lucide-react";
import { Badge } from "./ui";
import { deadlineInfo, isLate, type DisplayStatus } from "@/lib/utils";

const MAP: Record<DisplayStatus, { label: string; tone: "warning" | "primary" | "success" | "danger"; Icon: typeof Clock }> = {
  pending: { label: "Pending", tone: "warning", Icon: Clock },
  submitted: { label: "Submitted", tone: "primary", Icon: FileCheck2 },
  graded: { label: "Graded", tone: "success", Icon: CheckCircle2 },
  overdue: { label: "Overdue", tone: "danger", Icon: AlertCircle },
};

export function StatusBadge({ status, late }: { status: DisplayStatus; late?: boolean }) {
  const { label, tone, Icon } = MAP[status];
  return (
    <span className="inline-flex items-center gap-1.5">
      <Badge tone={tone}>
        <Icon className="h-3 w-3" aria-hidden />
        {label}
      </Badge>
      {late && <Badge tone="warning">Late</Badge>}
    </span>
  );
}

/** Pill showing time left: green, amber under 48h, red when past due. */
export function DeadlinePill({ dueDate, done }: { dueDate: string; done?: boolean }) {
  if (done) return null;
  const { label, tone } = deadlineInfo(dueDate);
  return (
    <Badge tone={tone}>
      <Timer className="h-3 w-3" aria-hidden />
      {label}
    </Badge>
  );
}

export { isLate };
