"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import ConfirmationDialog from "./ConfirmationDialog";
import DataTable, { type Column } from "./DataTable";
import FilterDropdown from "./FilterDropdown";
import SearchBar from "./SearchBar";
import Switch from "./Switch";
import UserFormModal from "./UserFormModal";
import { Badge, Button, Card, PageHeader, Pagination } from "./ui";
import { ApiClientError, api, useDebounce, useFetch } from "@/hooks/useApi";
import { fmtDate, initials, qs } from "@/lib/utils";
import type { ClassDTO, UserDTO } from "@/types";

const LIMIT = 10;

/** Shared admin table for students and teachers: search, filters, sorting, pagination, CRUD, activate/deactivate. */
export default function UserTable({ role, initialQ = "" }: { role: "student" | "teacher"; initialQ?: string }) {
  const isStudent = role === "student";
  const [q, setQ] = useState(initialQ);
  const [className, setClassName] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<{ open: boolean; user: UserDTO | null }>({ open: false, user: null });
  const [toDelete, setToDelete] = useState<UserDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const debouncedQ = useDebounce(q);
  useEffect(() => setPage(1), [debouncedQ, className, status, sort]);

  const url = useMemo(
    () => `/api/users${qs({ role, q: debouncedQ.trim(), className, isActive: status, sort, page, limit: LIMIT })}`,
    [role, debouncedQ, className, status, sort, page],
  );
  const { data, meta, loading, error, reload } = useFetch<UserDTO[]>(url);
  const { data: classes = [] } = useFetch<ClassDTO[]>("/api/classes");

  async function toggleActive(u: UserDTO, next: boolean) {
    setBusyId(u._id);
    try {
      await api(`/api/users/${u._id}`, { method: "PUT", body: { isActive: next } });
      toast.success(`${u.name} ${next ? "activated" : "deactivated"}`);
      reload();
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Could not update the account");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api(`/api/users/${toDelete._id}`, { method: "DELETE" });
      toast.success(`${toDelete.name} was deleted`);
      setToDelete(null);
      // Step back a page if the last row of the final page was removed.
      if ((data?.length ?? 0) === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Could not delete the user");
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  const columns: Column<UserDTO>[] = [
    {
      key: "name",
      header: "Name",
      sortKey: "name",
      cell: (u) => (
        <div className="flex items-center gap-3 text-left">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold text-white">
            {initials(u.name)}
          </span>
          <div className="min-w-0">
            {isStudent ? (
              <Link href={`/admin/students/${u._id}`} className="block truncate font-medium hover:text-primary hover:underline">
                {u.name}
              </Link>
            ) : (
              <p className="truncate font-medium">{u.name}</p>
            )}
            <p className="truncate text-xs text-muted">{u.email}</p>
          </div>
        </div>
      ),
    },
    ...(isStudent
      ? [{ key: "className", header: "Class", sortKey: "className", cell: (u: UserDTO) => <Badge tone="primary">{u.className ?? "-"}</Badge> }]
      : []),
    {
      key: "status",
      header: "Status",
      cell: (u) => (
        <div className="flex items-center gap-2">
          <Switch
            checked={u.isActive}
            disabled={busyId === u._id}
            onChange={(v) => toggleActive(u, v)}
            label={`${u.isActive ? "Deactivate" : "Activate"} ${u.name}`}
          />
          <Badge tone={u.isActive ? "success" : "neutral"}>{u.isActive ? "Active" : "Inactive"}</Badge>
        </div>
      ),
    },
    { key: "createdAt", header: "Joined", sortKey: "createdAt", cell: (u) => <span className="text-muted">{fmtDate(u.createdAt)}</span> },
    {
      key: "actions",
      header: "Actions",
      className: "w-28",
      cell: (u) => (
        <div className="flex justify-end gap-1 md:justify-start">
          <Button variant="ghost" size="sm" aria-label={`Edit ${u.name}`} onClick={() => setForm({ open: true, user: u })}>
            <Pencil className="h-4 w-4" aria-hidden />
          </Button>
          <Button variant="ghost" size="sm" aria-label={`Delete ${u.name}`} className="hover:text-danger" onClick={() => setToDelete(u)}>
            <Trash2 className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      ),
    },
  ];

  const noun = isStudent ? "student" : "teacher";
  return (
    <>
      <PageHeader
        title={isStudent ? "Students" : "Teachers"}
        subtitle={`Add, edit and manage ${noun} accounts.`}
        action={
          <Button onClick={() => setForm({ open: true, user: null })}>
            <Plus className="h-4 w-4" aria-hidden /> Add {noun}
          </Button>
        }
      />
      <Card className="p-0">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchBar value={q} onChange={setQ} placeholder={`Search ${noun}s by name or email`} />
          {isStudent && (
            <FilterDropdown
              label="Classes"
              value={className}
              onChange={setClassName}
              options={classes.map((c) => ({ value: c.label, label: c.label }))}
            />
          )}
          <FilterDropdown
            label="Status"
            allLabel="Any status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "true", label: "Active" },
              { value: "false", label: "Inactive" },
            ]}
          />
        </div>

        {error && !data ? (
          <div className="p-8 text-center text-sm">
            <p className="text-danger">{error}</p>
            <Button variant="secondary" className="mt-3" onClick={reload}>
              Retry
            </Button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={data ?? []}
            loading={loading}
            sort={sort}
            onSort={setSort}
            empty={{
              title: `No ${noun}s found`,
              text: q || className || status ? "Try changing your search or filters." : `Add your first ${noun} to get started.`,
              action: !(q || className || status) ? <Button onClick={() => setForm({ open: true, user: null })}>Add {noun}</Button> : undefined,
            }}
          />
        )}
        <Pagination page={page} limit={LIMIT} total={meta?.total ?? 0} onChange={setPage} />
      </Card>

      <UserFormModal
        open={form.open}
        role={role}
        user={form.user}
        classes={classes}
        onClose={() => setForm({ open: false, user: null })}
        onSaved={reload}
      />
      <ConfirmationDialog
        open={!!toDelete}
        title={`Delete ${noun}?`}
        message={`${toDelete?.name ?? "This user"} will be permanently removed, along with a student's submissions. Teachers who created assignments cannot be deleted; deactivate them instead.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
