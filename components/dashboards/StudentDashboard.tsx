"use client";

import Link from "next/link";
import { BookOpen, CalendarClock, CheckCircle2, Clock, FileCheck2, MessageSquareText, Percent } from "lucide-react";
import { Bars, ChartCard, TrendLine } from "@/components/Charts";
import DashboardCard from "@/components/DashboardCard";
import { DeadlinePill } from "@/components/StatusBadge";
import { Badge, Card, EmptyState } from "@/components/ui";
import { useFetch } from "@/hooks/useApi";
import { fmtDate } from "@/lib/utils";
import ProgressRing from "@/components/ProgressRing";
import Hero from "./Hero";
import { DashboardError, DashboardSkeleton } from "./shared";

interface StudentStats {
  totalAssignments: number;
  pending: number;
  overdue: number;
  submitted: number;
  graded: number;
  avgPercent: number;
  performance: { label: string; percent: number; date: string }[];
  bySubject: { subject: string; avg: number }[];
  dueSoon: { _id: string; title: string; subject: string; dueDate: string; totalMarks: number }[];
  latestFeedback: { title: string; percent: number; feedback?: string } | null;
}

export default function StudentDashboard({ user }: { user: { name: string; email: string; className?: string } }) {
  const { data, loading, error, reload } = useFetch<StudentStats>("/api/stats");

  return (
    <div className="space-y-6">
      <Hero
        eyebrow="Welcome back"
        title={user.name}
        aside={
          data ? (
            <ProgressRing
              value={data.totalAssignments ? ((data.submitted + data.graded) / data.totalAssignments) * 100 : 0}
              label="Completed"
            />
          ) : undefined
        }
      >
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-white/15 px-3 py-1">Class {user.className ?? "-"}</span>
          <span className="rounded-full bg-white/15 px-3 py-1">{user.email}</span>
        </div>
      </Hero>

      {loading && !data ? (
        <DashboardSkeleton />
      ) : error || !data ? (
        <DashboardError message={error ?? "No data"} onRetry={reload} />
      ) : (
        <>
          <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <DashboardCard label="Total assignments" value={data.totalAssignments} icon={BookOpen} />
            <DashboardCard label="Pending" value={data.pending} icon={Clock} tone="warning" hint={data.overdue ? `${data.overdue} overdue` : undefined} />
            <DashboardCard label="Submitted" value={data.submitted} icon={FileCheck2} tone="accent" hint="Awaiting marks" />
            <DashboardCard label="Evaluated" value={data.graded} icon={CheckCircle2} tone="success" />
            <DashboardCard label="Average score" value={data.avgPercent} suffix="%" decimals={1} icon={Percent} tone="primary" />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <ChartCard title="Academic performance" subtitle="Score (%) on each graded assignment" className="lg:col-span-2">
              <TrendLine data={data.performance} xKey="label" yKey="percent" unit="%" domain={[0, 100]} />
            </ChartCard>
            <Card>
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <CalendarClock className="h-4 w-4 text-primary" aria-hidden /> Upcoming deadlines
              </h3>
              {data.dueSoon.length === 0 ? (
                <EmptyState title="All caught up" text="No pending assignments right now." />
              ) : (
                <ul className="mt-4 space-y-3">
                  {data.dueSoon.map((a) => (
                    <li key={a._id}>
                      <Link href={`/student/assignments/${a._id}`} className="block rounded-xl p-2 transition-colors hover:bg-primary/5">
                        <p className="truncate text-sm font-medium">{a.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <Badge>{a.subject}</Badge>
                          <DeadlinePill dueDate={a.dueDate} />
                        </div>
                        <p className="mt-1 text-xs text-muted">Due {fmtDate(a.dueDate)}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Average by subject" subtitle="Percent across graded work">
              <Bars data={data.bySubject} xKey="subject" yKey="avg" unit="%" domain={[0, 100]} />
            </ChartCard>
            <Card>
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <MessageSquareText className="h-4 w-4 text-primary" aria-hidden /> Latest teacher feedback
              </h3>
              {data.latestFeedback ? (
                <div className="mt-4 rounded-xl bg-primary/5 p-4">
                  <p className="text-sm font-medium">{data.latestFeedback.title}</p>
                  <p className="mt-1 text-xs text-muted">Scored {data.latestFeedback.percent}%</p>
                  <p className="mt-3 text-sm">{data.latestFeedback.feedback}</p>
                </div>
              ) : (
                <EmptyState title="No feedback yet" text="Feedback appears after your teacher grades your work." />
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
