"use client";

import { AlertTriangle } from "lucide-react";
import { Button, EmptyState, Skeleton } from "@/components/ui";

export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

export function DashboardError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-2xl border border-line bg-card shadow-soft">
      <EmptyState
        title="Could not load the dashboard"
        text={message}
        action={
          <Button onClick={onRetry}>
            <AlertTriangle className="h-4 w-4" aria-hidden /> Retry
          </Button>
        }
      />
    </div>
  );
}
