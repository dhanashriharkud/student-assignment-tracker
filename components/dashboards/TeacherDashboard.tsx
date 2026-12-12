"use client";

import Link from "next/link";
import { CalendarClock, CheckCircle2, ClipboardList, Hourglass, Percent } from "lucide-react";
import { Bars, ChartCard } from "@/components/Charts";
import DashboardCard from "@/components/DashboardCard";
import { DeadlinePill, StatusBadge } from "@/components/StatusBadge";
import { Card, EmptyState } from "@/components/ui";
import { useFetch } from "@/hooks/useApi";
import { fmtDateTime } from "@/lib/utils";
import Hero from "./Hero";
import { DashboardError, DashboardSkeleton } from "./shared";

interface TeacherStats {
  totalAssignments: number;
  activeAssignments: number;
  pendingSubmissions: number;
  evaluated: number;
  avgPercent: number;
  dueThisWeek: number;
  perAssignment: { label: string; avg: number; submissions: number }[];
  recentSubmissions: {
    _id: string;
    assignmentId: string;
    assignmentTitle: string;
    studentName: string;
    status: "submitted" | "graded";
    submittedAt: string;
  }[];
  upcoming: { _id: string; title: string; className: string; dueDate: string }[];
}

export default function TeacherDashboard({ name }: { name: string }) {
  const { data, loading, error, reload } = useFetch<TeacherStats>("/api/stats");
  if (loading && !data) return <DashboardSkeleton />;
  if (error || !data) return <DashboardError message={error ?? "No data"} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <Hero eyebrow="Welcome back" title={name}>
        You have <span className="font-semibold text-white">{data.pendingSubmissions}</span> submission
        {data.pendingSubmissions === 1 ? "" : "s"} waiting for evaluation and{" "}
        <span className="font-semibold text-white">{data.dueThisWeek}</span> deadline{data.dueThisWeek === 1 ? "" : "s"} this week.
      </Hero>

      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard label="Total assignments" value={data.totalAssignments} icon={ClipboardList} hint={`${data.activeAssignments} still open`} />
        <DashboardCard label="Pending submissions" value={data.pendingSubmissions} icon={Hourglass} tone="warning" hint="Waiting for evaluation" />
        <DashboardCard label="Evaluated" value={data.evaluated} icon={CheckCircle2} tone="success" />
        <DashboardCard label="Average score" value={data.avgPercent} suffix="%" decimals={1} icon={Percent} tone="accent" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Average score per assignment" subtitle="Graded work, percent" className="lg:col-span-2">
          <Bars data={data.perAssignment} xKey="label" yKey="avg" unit="%" domain={[0, 100]} />
        </ChartCard>
        <Card>
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <CalendarClock className="h-4 w-4 text-primary" aria-hidden /> Upcoming deadlines
          </h3>
          {data.upcoming.length === 0 ? (
            <EmptyState title="Nothing due soon" />
          ) : (
            <ul className="mt-4 space-y-3">
              {data.upcoming.map((a) => (
                <li key={a._id}>
                  <Link href={`/teacher/assignments/${a._id}`} className="block rounded-xl p-2 transition-colors hover:bg-primary/5">
                    <p className="truncate text-sm font-medium">{a.title}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                      Class {a.className} <DeadlinePill dueDate={a.dueDate} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-0">
        <h3 className="px-5 pt-5 text-base font-semibold">Recent student submissions</h3>
        {data.recentSubmissions.length === 0 ? (
          <EmptyState title="No submissions yet" text="Submissions appear here as students turn in their work." />
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {data.recentSubmissions.map((s) => (
              <li key={s._id}>
                <Link
                  href={`/teacher/assignments/${s.assignmentId}/submissions/${s._id}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 transition-colors hover:bg-primary/5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.studentName}</p>
                    <p className="truncate text-xs text-muted">
                      {s.assignmentTitle} · {fmtDateTime(s.submittedAt)}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
