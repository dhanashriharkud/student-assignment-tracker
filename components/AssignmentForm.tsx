"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button, Card, Field, Input, Select, Textarea } from "./ui";
import { ApiClientError, api, useFetch } from "@/hooks/useApi";
import { assignmentFormSchema, type AssignmentFormInput } from "@/lib/validators";
import type { AssignmentDTO, ClassDTO } from "@/types";

/** ISO string -> value for <input type="datetime-local"> in the viewer's local time. */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const SUBJECTS = ["Mathematics", "Physics", "Chemistry", "Biology", "English", "History", "Geography", "Computer Science"];

/** One form for both create and edit; pass `assignment` to edit. */
export default function AssignmentForm({ assignment }: { assignment?: AssignmentDTO }) {
  const router = useRouter();
  const editing = !!assignment;
  const { data: classes } = useFetch<ClassDTO[]>("/api/classes");
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AssignmentFormInput>({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: assignment
      ? {
          title: assignment.title,
          description: assignment.description,
          subject: assignment.subject,
          className: assignment.className,
          totalMarks: assignment.totalMarks,
          dueDate: toLocalInput(assignment.dueDate),
        }
      : { title: "", description: "", subject: "", className: "", totalMarks: 100, dueDate: "" },
  });

  // The class options load asynchronously; re-apply the saved class once they exist so the select shows it.
  useEffect(() => {
    if (classes && assignment) setValue("className", assignment.className);
  }, [classes, assignment, setValue]);

  async function onSubmit(v: AssignmentFormInput) {
    const due = new Date(v.dueDate);
    if (Number.isNaN(due.getTime())) return setError("dueDate", { message: "Choose a valid deadline" });
    if (!editing && due.getTime() <= Date.now()) return setError("dueDate", { message: "Deadline must be in the future" });
    try {
      const body = { ...v, dueDate: due.toISOString() };
      const { data } = editing
        ? await api<AssignmentDTO>(`/api/assignments/${assignment!._id}`, { method: "PUT", body })
        : await api<AssignmentDTO>("/api/assignments", { method: "POST", body });
      toast.success(editing ? "Assignment updated" : "Assignment created");
      router.push(`/teacher/assignments/${data._id}`);
      router.refresh();
    } catch (e) {
      if (e instanceof ApiClientError) {
        for (const [field, msgs] of Object.entries(e.fields ?? {})) {
          if (msgs?.[0]) setError(field as keyof AssignmentFormInput, { message: msgs[0] });
        }
        toast.error(e.message);
      } else toast.error("Could not save the assignment. Please try again.");
    }
  }

  return (
    <Card className="mx-auto max-w-3xl">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label="Title" error={errors.title?.message}>
          <Input placeholder="e.g. Quadratic equations worksheet" invalid={!!errors.title} {...register("title")} />
        </Field>
        <Field label="Description and instructions" error={errors.description?.message}>
          <Textarea rows={6} placeholder="Explain what students need to do…" invalid={!!errors.description} {...register("description")} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Subject" error={errors.subject?.message}>
            <Input list="subjects" placeholder="Choose or type a subject" invalid={!!errors.subject} {...register("subject")} />
            <datalist id="subjects">
              {SUBJECTS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>
          <Field label="Class" error={errors.className?.message}>
            <Select invalid={!!errors.className} {...register("className")}>
              <option value="">Select class</option>
              {classes?.map((c) => (
                <option key={c._id} value={c.label}>
                  {c.label} ({c.academicYear})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Deadline" error={errors.dueDate?.message}>
            <Input type="datetime-local" invalid={!!errors.dueDate} {...register("dueDate")} />
          </Field>
          <Field label="Total marks" error={errors.totalMarks?.message}>
            <Input type="number" min={1} max={1000} invalid={!!errors.totalMarks} {...register("totalMarks", { valueAsNumber: true })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 border-t border-line pt-5">
          <Link
            href={editing ? `/teacher/assignments/${assignment!._id}` : "/teacher/assignments"}
            className="inline-flex h-10 items-center rounded-xl border border-line bg-card px-4 text-sm font-medium hover:bg-bg"
          >
            Cancel
          </Link>
          <Button type="submit" loading={isSubmitting}>
            {editing ? "Save changes" : "Create assignment"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
