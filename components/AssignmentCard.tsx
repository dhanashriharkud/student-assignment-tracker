"use client";

import Link from "next/link";
import { CalendarDays, Pencil, Trash2, Trophy, Users } from "lucide-react";
import { DeadlinePill, StatusBadge } from "./StatusBadge";
import { Badge, Button } from "./ui";
import { fmtDateTime, isLate, statusOf } from "@/lib/utils";
import type { AssignmentDTO } from "@/types";

export default function AssignmentCard({
  a,
  role,
  onDelete,
}: {
  a: AssignmentDTO;
  role: "teacher" | "student" | "admin";
  onDelete?: (a: AssignmentDTO) => void;
}) {
  const base = `/${role === "admin" ? "teacher" : role}/assignments/${a._id}`;
  const status = statusOf(a.dueDate, a.submission);
  const teacher = typeof a.teacherId === "object" ? a.teacherId.name : null;

  return (
    <article className="group flex flex-col rounded-2xl border border-line bg-card p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="primary">{a.subject}</Badge>
        <Badge>Class {a.className}</Badge>
        {role === "student" && <StatusBadge status={status} late={a.submission ? isLate(a.dueDate, a.submission.submittedAt) : false} />}
      </div>

      <h3 className="mt-3 text-lg font-semibold leading-snug">
        <Link href={base} className="after:absolute after:inset-0 hover:text-primary">
          {a.title}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{a.description}</p>

      <dl className="mt-4 space-y-1.5 text-sm text-muted">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
          <dt className="sr-only">Due</dt>
          <dd>{fmtDateTime(a.dueDate)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 shrink-0" aria-hidden />
          <dt className="sr-only">Total marks</dt>
          <dd>
            {role === "student" && a.submission?.status === "graded" ? (
              <span className="font-medium text-success">
                {a.submission.marksObtained} / {a.totalMarks} marks
              </span>
            ) : (
              `${a.totalMarks} marks`
            )}
          </dd>
        </div>
        {role !== "student" && a.counts && (
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0" aria-hidden />
            <dt className="sr-only">Submissions</dt>
            <dd>
              {a.counts.total}/{a.counts.students} submitted · {a.counts.graded} graded
            </dd>
          </div>
        )}
        {role === "student" && teacher && <p className="text-xs">By {teacher}</p>}
      </dl>

      <div className="relative z-10 mt-4 flex items-center justify-between gap-2 border-t border-line pt-4">
        <DeadlinePill dueDate={a.dueDate} done={!!a.submission} />
        {role === "teacher" && onDelete && (
          <div className="ml-auto flex gap-1">
            <Link
              href={`${base}/edit`}
              aria-label={`Edit ${a.title}`}
              className="inline-flex h-8 items-center rounded-xl px-3 text-muted transition-colors hover:bg-line/50 hover:text-fg"
            >
              <Pencil className="h-4 w-4" aria-hidden />
            </Link>
            <Button variant="ghost" size="sm" aria-label={`Delete ${a.title}`} className="hover:text-danger" onClick={() => onDelete(a)}>
              <Trash2 className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
