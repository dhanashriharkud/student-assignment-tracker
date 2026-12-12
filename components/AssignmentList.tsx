"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import AssignmentCard from "./AssignmentCard";
import ConfirmationDialog from "./ConfirmationDialog";
import FilterDropdown from "./FilterDropdown";
import SearchBar from "./SearchBar";
import { Button, Card, EmptyState, PageHeader, Pagination, Select, Skeleton } from "./ui";
import { ApiClientError, api, useDebounce, useFetch } from "@/hooks/useApi";
import { qs } from "@/lib/utils";
import type { AssignmentDTO, ClassDTO } from "@/types";

const LIMIT = 9;

const STUDENT_STATUS = [
  { value: "pending", label: "Pending" },
  { value: "submitted", label: "Submitted" },
  { value: "graded", label: "Graded" },
  { value: "overdue", label: "Overdue" },
];
const TEACHER_STATUS = [
  { value: "active", label: "Open" },
  { value: "closed", label: "Closed" },
];
const SORTS = [
  { value: "dueDate", label: "Deadline: soonest first" },
  { value: "-dueDate", label: "Deadline: latest first" },
  { value: "-createdAt", label: "Newest first" },
  { value: "title", label: "Title A to Z" },
  { value: "-totalMarks", label: "Highest marks" },
];

export default function AssignmentList({ role, initialQ = "" }: { role: "teacher" | "student"; initialQ?: string }) {
  const isTeacher = role === "teacher";
  const [q, setQ] = useState(initialQ);
  const [subject, setSubject] = useState("");
  const [className, setClassName] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState(isTeacher ? "-createdAt" : "dueDate");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<AssignmentDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedQ = useDebounce(q);
  useEffect(() => setPage(1), [debouncedQ, subject, className, status, sort]);

  const url = useMemo(
    () => `/api/assignments${qs({ q: debouncedQ.trim(), subject, className, status, sort, page, limit: LIMIT })}`,
    [debouncedQ, subject, className, status, sort, page],
  );
  const { data, meta, loading, error, reload } = useFetch<AssignmentDTO[]>(url);
  const { data: classes = [] } = useFetch<ClassDTO[]>(isTeacher ? "/api/classes" : null);
  // Subject options come from an unfiltered, larger fetch so choosing one does not hide the others.
  const { data: all = [] } = useFetch<AssignmentDTO[]>("/api/assignments?limit=50");
  const subjects = useMemo(() => [...new Set(all.map((a) => a.subject))].sort(), [all]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const { data: res } = await api<{ submissionsRemoved: number }>(`/api/assignments/${toDelete._id}`, { method: "DELETE" });
      toast.success(`Assignment deleted${res.submissionsRemoved ? ` along with ${res.submissionsRemoved} submission(s)` : ""}`);
      if ((data?.length ?? 0) === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Could not delete the assignment");
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  const filtered = !!(q || subject || className || status);
  return (
    <>
      <PageHeader
        title="Assignments"
        subtitle={isTeacher ? "Create, edit and review your assignments." : "Everything assigned to your class."}
        action={
          isTeacher && (
            <Link
              href="/teacher/assignments/new"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 text-sm font-medium text-white shadow-sm transition-all hover:shadow-lift hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden /> New assignment
            </Link>
          )
        }
      />

      <Card className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBar value={q} onChange={setQ} placeholder="Search by title" />
        <FilterDropdown label="Subjects" value={subject} onChange={setSubject} options={subjects.map((s) => ({ value: s, label: s }))} />
        {isTeacher && (
          <FilterDropdown label="Classes" value={className} onChange={setClassName} options={classes.map((c) => ({ value: c.label, label: c.label }))} />
        )}
        <FilterDropdown label="Status" allLabel="Any status" value={status} onChange={setStatus} options={isTeacher ? TEACHER_STATUS : STUDENT_STATUS} />
        <Select aria-label="Sort assignments" value={sort} onChange={(e) => setSort(e.target.value)} className="w-full sm:ml-auto sm:w-52">
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </Card>

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : error && !data ? (
        <Card>
          <EmptyState title="Could not load assignments" text={error} action={<Button onClick={reload}>Retry</Button>} />
        </Card>
      ) : !data?.length ? (
        <Card>
          <EmptyState
            title={filtered ? "No assignments match" : "No assignments yet"}
            text={filtered ? "Try changing your search or filters." : isTeacher ? "Create your first assignment to get started." : "Your teachers have not assigned anything yet."}
          />
        </Card>
      ) : (
        <div className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {data.map((a) => (
            <div key={a._id} className="relative">
              <AssignmentCard a={a} role={role} onDelete={isTeacher ? setToDelete : undefined} />
            </div>
          ))}
        </div>
      )}

      <Card className="mt-6 p-0">
        <Pagination page={page} limit={LIMIT} total={meta?.total ?? 0} onChange={setPage} />
        {(meta?.total ?? 0) === 0 && <p className="p-4 text-center text-xs text-muted">Total assignments: 0</p>}
      </Card>

      <ConfirmationDialog
        open={!!toDelete}
        title="Delete assignment?"
        message={`"${toDelete?.title ?? ""}" and every student submission for it will be permanently deleted. This cannot be undone.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
