"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Eye, FilePen, Pencil, Trophy } from "lucide-react";
import { DeadlinePill, StatusBadge } from "./StatusBadge";
import DataTable, { type Column } from "./DataTable";
import FilterDropdown from "./FilterDropdown";
import SearchBar from "./SearchBar";
import { Badge, Button, Card, EmptyState, Pagination, Skeleton } from "./ui";
import { useDebounce, useFetch } from "@/hooks/useApi";
import { fmtDateTime, isLate, qs } from "@/lib/utils";
import type { AssignmentDTO, SubmissionDTO } from "@/types";

const LIMIT = 8;

function Header({ a, role }: { a: AssignmentDTO; role: "teacher" | "student" }) {
  const teacher = typeof a.teacherId === "object" ? a.teacherId.name : "";
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap gap-2">
            <Badge tone="primary">{a.subject}</Badge>
            <Badge>Class {a.className}</Badge>
          </div>
          <h1 className="text-2xl font-bold sm:text-3xl">{a.title}</h1>
          {teacher && <p className="mt-1 text-sm text-muted">Assigned by {teacher}</p>}
        </div>
        {role === "teacher" && (
          <Link
            href={`/teacher/assignments/${a._id}/edit`}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-card px-4 text-sm font-medium hover:bg-bg"
          >
            <Pencil className="h-4 w-4" aria-hidden /> Edit
          </Link>
        )}
      </div>
      <dl className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
        <div className="flex items-start gap-3">
          <CalendarDays className="mt-0.5 h-5 w-5 text-primary" aria-hidden />
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Deadline</dt>
            <dd className="text-sm font-medium">{fmtDateTime(a.dueDate)}</dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Trophy className="mt-0.5 h-5 w-5 text-primary" aria-hidden />
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Total marks</dt>
            <dd className="text-sm font-medium">{a.totalMarks}</dd>
          </div>
        </div>
        <div>
          <dt className="mb-1 text-xs uppercase tracking-wide text-muted">Time left</dt>
          <dd>
            <DeadlinePill dueDate={a.dueDate} />
          </dd>
        </div>
      </dl>
      <div className="mt-5 border-t border-line pt-5">
        <h2 className="mb-2 text-sm font-semibold">Instructions</h2>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{a.description}</p>
      </div>
    </Card>
  );
}

function StudentView({ a }: { a: AssignmentDTO }) {
  const s = a.submission as (AssignmentDTO["submission"] & { answer?: string }) | null;
  const closed = new Date(a.dueDate).getTime() < Date.now();
  return (
    <div className="space-y-6">
      <Header a={a} role="student" />
      <Card>
        <h2 className="mb-3 text-base font-semibold">Your submission</h2>
        {!s ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <StatusBadge status={closed ? "overdue" : "pending"} />
              <p className="text-sm text-muted">
                {closed ? "The deadline has passed. You can still submit, and it will be marked late." : "You have not submitted yet."}
              </p>
            </div>
            <Link
              href={`/student/assignments/${a._id}/submit`}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 text-sm font-medium text-white shadow-sm hover:shadow-lift"
            >
              <FilePen className="h-4 w-4" aria-hidden /> Submit answer
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={s.status === "graded" ? "graded" : "submitted"} late={isLate(a.dueDate, s.submittedAt)} />
              <span className="text-sm text-muted">Submitted {fmtDateTime(s.submittedAt)}</span>
              {s.status !== "graded" && (
                <Link href={`/student/assignments/${a._id}/submit`} className="ml-auto text-sm font-medium text-primary hover:underline">
                  Edit answer
                </Link>
              )}
            </div>
            <div className="rounded-xl bg-bg p-4">
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Your answer</p>
              <p className="whitespace-pre-wrap text-sm">{s.answer}</p>
            </div>
            {s.status === "graded" && (
              <div className="rounded-xl border border-success/30 bg-success/5 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">Marks</p>
                <p className="font-display text-3xl font-bold text-success">
                  {s.marksObtained} <span className="text-lg font-medium text-muted">/ {a.totalMarks}</span>
                </p>
                <p className="mt-3 text-xs font-medium uppercase tracking-wide text-muted">Teacher feedback</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{s.teacherFeedback || "No written feedback."}</p>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

function TeacherView({ a }: { a: AssignmentDTO }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("-submittedAt");
  const [page, setPage] = useState(1);
  const dq = useDebounce(q);
  useEffect(() => setPage(1), [dq, status, sort]);

  const url = useMemo(
    () => `/api/submissions${qs({ assignmentId: a._id, q: dq.trim(), status, sort, page, limit: LIMIT })}`,
    [a._id, dq, status, sort, page],
  );
  const { data, meta, loading, error, reload } = useFetch<SubmissionDTO[]>(url);

  const columns: Column<SubmissionDTO>[] = [
    {
      key: "student",
      header: "Student",
      cell: (s) => {
        const st = typeof s.studentId === "object" ? s.studentId : null;
        return (
          <div className="text-left">
            <p className="font-medium">{st?.name ?? "Student"}</p>
            <p className="text-xs text-muted">{st?.email}</p>
          </div>
        );
      },
    },
    { key: "submittedAt", header: "Submitted", sortKey: "submittedAt", cell: (s) => <span className="text-muted">{fmtDateTime(s.submittedAt)}</span> },
    {
      key: "status",
      header: "Status",
      sortKey: "status",
      cell: (s) => <StatusBadge status={s.status} late={isLate(a.dueDate, s.submittedAt)} />,
    },
    {
      key: "marks",
      header: "Marks",
      sortKey: "marksObtained",
      cell: (s) => (s.marksObtained != null ? `${s.marksObtained} / ${a.totalMarks}` : <span className="text-muted">-</span>),
    },
    {
      key: "actions",
      header: "",
      cell: (s) => (
        <Link
          href={`/teacher/assignments/${a._id}/submissions/${s._id}`}
          className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-primary/10 px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden /> {s.status === "graded" ? "Review" : "Evaluate"}
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Header a={a} role="teacher" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-muted">Submitted</p>
          <p className="font-display text-2xl font-bold">
            {a.counts?.total ?? 0} <span className="text-base font-medium text-muted">/ {a.counts?.students ?? 0} students</span>
          </p>
        </Card>
        <Card>
          <p className="text-sm text-muted">Evaluated</p>
          <p className="font-display text-2xl font-bold text-success">{a.counts?.graded ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">Waiting for evaluation</p>
          <p className="font-display text-2xl font-bold text-warning">{(a.counts?.total ?? 0) - (a.counts?.graded ?? 0)}</p>
        </Card>
      </div>

      <Card className="p-0">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <h2 className="text-base font-semibold sm:mr-auto">Student submissions</h2>
          <SearchBar value={q} onChange={setQ} placeholder="Search student name" />
          <FilterDropdown
            label="Status"
            allLabel="Any status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "submitted", label: "Awaiting evaluation" },
              { value: "graded", label: "Graded" },
            ]}
          />
        </div>
        {error && !data ? (
          <EmptyState title="Could not load submissions" text={error} action={<Button onClick={reload}>Retry</Button>} />
        ) : (
          <DataTable
            columns={columns}
            rows={data ?? []}
            loading={loading}
            sort={sort}
            onSort={setSort}
            empty={{ title: "No submissions found", text: q || status ? "Try changing your filters." : "Nobody has submitted yet." }}
          />
        )}
        <Pagination page={page} limit={LIMIT} total={meta?.total ?? 0} onChange={setPage} />
      </Card>
    </div>
  );
}

export default function AssignmentDetail({ id, role }: { id: string; role: "teacher" | "student" }) {
  const { data, loading, error, reload } = useFetch<AssignmentDTO>(`/api/assignments/${id}`);
  const back = `/${role}/assignments`;

  return (
    <>
      <Link href={back} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to assignments
      </Link>
      {loading && !data ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      ) : error || !data ? (
        <Card>
          <EmptyState
            title="Assignment unavailable"
            text={error ?? "It may have been removed or you may not have access."}
            action={<Button onClick={reload}>Retry</Button>}
          />
        </Card>
      ) : role === "student" ? (
        <StudentView a={data} />
      ) : (
        <TeacherView a={data} />
      )}
    </>
  );
}
