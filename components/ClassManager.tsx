"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarRange, Pencil, Plus, Trash2, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import ConfirmationDialog from "./ConfirmationDialog";
import Modal from "./Modal";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Skeleton } from "./ui";
import { ApiClientError, api, useFetch } from "@/hooks/useApi";
import { classSchema, type ClassInput } from "@/lib/validators";
import type { ClassDTO, UserDTO } from "@/types";

function defaultYear() {
  const y = new Date().getFullYear();
  return `${y}-${y + 1}`;
}

function ClassFormModal({
  open,
  item,
  teachers,
  onClose,
  onSaved,
}: {
  open: boolean;
  item: ClassDTO | null;
  teachers: UserDTO[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ClassInput>({ resolver: zodResolver(classSchema) });

  useEffect(() => {
    if (!open) return;
    const t = item?.classTeacherId;
    reset({
      className: item?.className ?? "",
      section: item?.section ?? "",
      academicYear: item?.academicYear ?? defaultYear(),
      classTeacherId: typeof t === "object" && t ? t._id : "",
    });
  }, [open, item, reset]);

  async function onSubmit(v: ClassInput) {
    try {
      const body = { ...v, classTeacherId: v.classTeacherId || null };
      if (item) await api(`/api/classes/${item._id}`, { method: "PUT", body });
      else await api("/api/classes", { method: "POST", body });
      toast.success(item ? "Class updated" : "Class created");
      onSaved();
      onClose();
    } catch (e) {
      if (e instanceof ApiClientError) {
        for (const [field, msgs] of Object.entries(e.fields ?? {})) {
          if (msgs?.[0]) setError(field as keyof ClassInput, { message: msgs[0] });
        }
        toast.error(e.status === 409 || e.status === 400 ? e.message : "Could not save the class");
      } else toast.error("Could not save the class");
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={item ? "Edit class" : "Create class"}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Class" error={errors.className?.message}>
            <Input placeholder="10" invalid={!!errors.className} {...register("className")} />
          </Field>
          <Field label="Section" error={errors.section?.message}>
            <Input placeholder="A" invalid={!!errors.section} {...register("section")} />
          </Field>
        </div>
        <Field label="Academic year" error={errors.academicYear?.message} hint="Format: 2026-2027">
          <Input invalid={!!errors.academicYear} {...register("academicYear")} />
        </Field>
        <Field label="Class teacher" error={errors.classTeacherId?.message}>
          <Select {...register("classTeacherId")}>
            <option value="">Not assigned</option>
            {teachers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {item ? "Save changes" : "Create class"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function ClassManager() {
  const { data, loading, error, reload } = useFetch<ClassDTO[]>("/api/classes");
  const { data: teachers = [] } = useFetch<UserDTO[]>("/api/users?role=teacher&isActive=true&limit=50");
  const [form, setForm] = useState<{ open: boolean; item: ClassDTO | null }>({ open: false, item: null });
  const [toDelete, setToDelete] = useState<ClassDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api(`/api/classes/${toDelete._id}`, { method: "DELETE" });
      toast.success(`Class ${toDelete.label} deleted`);
      reload();
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Could not delete the class");
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Classes"
        subtitle="Manage classes, sections, class teachers and academic years."
        action={
          <Button onClick={() => setForm({ open: true, item: null })}>
            <Plus className="h-4 w-4" aria-hidden /> Create class
          </Button>
        }
      />

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <EmptyState title="Could not load classes" text={error} action={<Button onClick={reload}>Retry</Button>} />
        </Card>
      ) : !data?.length ? (
        <Card>
          <EmptyState
            title="No classes yet"
            text="Create a class and section before adding students and assignments."
            action={<Button onClick={() => setForm({ open: true, item: null })}>Create class</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((c) => {
            const teacher = typeof c.classTeacherId === "object" && c.classTeacherId ? c.classTeacherId.name : null;
            return (
              <Card key={c._id} className="transition-all hover:-translate-y-0.5 hover:shadow-lift">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-2xl font-bold">Class {c.label}</p>
                    <Badge tone="primary" className="mt-1">
                      <CalendarRange className="h-3 w-3" aria-hidden /> {c.academicYear}
                    </Badge>
                  </div>
                  <div className="flex">
                    <Button variant="ghost" size="sm" aria-label={`Edit class ${c.label}`} onClick={() => setForm({ open: true, item: c })}>
                      <Pencil className="h-4 w-4" aria-hidden />
                    </Button>
                    <Button variant="ghost" size="sm" aria-label={`Delete class ${c.label}`} className="hover:text-danger" onClick={() => setToDelete(c)}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                </div>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-muted">
                    <UserRound className="h-4 w-4" aria-hidden />
                    <dt className="sr-only">Class teacher</dt>
                    <dd className="text-fg">{teacher ?? "No class teacher assigned"}</dd>
                  </div>
                  <div className="flex items-center gap-2 text-muted">
                    <Users className="h-4 w-4" aria-hidden />
                    <dt className="sr-only">Students</dt>
                    <dd className="text-fg">{c.studentCount ?? 0} students</dd>
                  </div>
                </dl>
              </Card>
            );
          })}
        </div>
      )}

      <ClassFormModal open={form.open} item={form.item} teachers={teachers} onClose={() => setForm({ open: false, item: null })} onSaved={reload} />
      <ConfirmationDialog
        open={!!toDelete}
        title="Delete class?"
        message={`Class ${toDelete?.label ?? ""} will be removed. Classes that still have students or assignments cannot be deleted.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
