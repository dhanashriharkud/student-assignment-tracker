"use client";

import Link from "next/link";
import { BookOpen, FilePlus2, GraduationCap, School, UserCheck, UserPlus, UserX, Users } from "lucide-react";
import { Bars, ChartCard, Donut, TrendLine } from "@/components/Charts";
import DashboardCard from "@/components/DashboardCard";
import { Card, EmptyState } from "@/components/ui";
import { useFetch } from "@/hooks/useApi";
import { fmtDateTime } from "@/lib/utils";
import type { Activity } from "@/types";
import Hero from "./Hero";
import { DashboardError, DashboardSkeleton } from "./shared";

interface AdminStats {
  students: number;
  teachers: number;
  classes: number;
  assignments: number;
  submissions: number;
  activeUsers: number;
  inactiveUsers: number;
  usersByRole: { name: string; value: number }[];
  submissionsPerWeek: { label: string; count: number }[];
  avgScorePerClass: { label: string; avg: number }[];
  activities: Activity[];
}

const ICON = { user: UserPlus, assignment: FilePlus2, submission: BookOpen };

export default function AdminDashboard({ name }: { name: string }) {
  const { data, loading, error, reload } = useFetch<AdminStats>("/api/stats");
  if (loading && !data) return <DashboardSkeleton />;
  if (error || !data) return <DashboardError message={error ?? "No data"} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <Hero eyebrow="Administrator" title={`Welcome, ${name.split(" ")[0] ?? name}`}>
        <p>
          {data.students} students and {data.teachers} teachers across {data.classes} classes.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { href: "/admin/students", label: "Manage students", Icon: GraduationCap },
            { href: "/admin/teachers", label: "Manage teachers", Icon: Users },
            { href: "/admin/classes", label: "Manage classes", Icon: School },
          ].map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-white/15 px-3 text-sm font-medium text-white backdrop-blur transition-colors hover:bg-white/25"
            >
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </Link>
          ))}
        </div>
      </Hero>

      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard label="Total students" value={data.students} icon={GraduationCap} />
        <DashboardCard label="Total teachers" value={data.teachers} icon={Users} tone="accent" />
        <DashboardCard label="Total classes" value={data.classes} icon={School} tone="warning" />
        <DashboardCard label="Total assignments" value={data.assignments} icon={BookOpen} tone="primary" hint={`${data.submissions} submissions received`} />
        <DashboardCard label="Active users" value={data.activeUsers} icon={UserCheck} tone="success" />
        <DashboardCard label="Inactive users" value={data.inactiveUsers} icon={UserX} tone="danger" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Submissions per week" subtitle="Last 8 weeks" className="lg:col-span-2">
          <TrendLine data={data.submissionsPerWeek} xKey="label" yKey="count" />
        </ChartCard>
        <ChartCard title="Users by role">
          <Donut data={data.usersByRole} />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Average score per class" subtitle="Graded work, percent" >
          <Bars data={data.avgScorePerClass} xKey="label" yKey="avg" unit="%" domain={[0, 100]} />
        </ChartCard>
        <Card>
          <h3 className="text-base font-semibold">Recent activity</h3>
          {data.activities.length === 0 ? (
            <EmptyState title="No activity yet" />
          ) : (
            <ul className="mt-4 space-y-4">
              {data.activities.map((a) => {
                const Icon = ICON[a.type];
                return (
                  <li key={a.id} className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm">{a.text}</p>
                      <p className="text-xs text-muted">{fmtDateTime(a.at)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
