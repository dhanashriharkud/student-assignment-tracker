"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Clock, Mail } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Skeleton, Textarea } from "./ui";
import { ApiClientError, api, useFetch } from "@/hooks/useApi";
import { fmtDateTime, isLate, percent, qs } from "@/lib/utils";
import { gradeFormSchema, type GradeFormInput } from "@/lib/validators";
import type { AssignmentDTO, SubmissionDTO } from "@/types";

type Student = { _id: string; name: string; email: string; className?: string };

function Inner({ sub, a, student, onSaved }: { sub: SubmissionDTO; a: AssignmentDTO; student: Student; onSaved: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"save" | "next" | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<GradeFormInput>({
    resolver: zodResolver(gradeFormSchema),
    defaultValues: { marksObtained: sub.marksObtained, teacherFeedback: sub.teacherFeedback ?? "" },
  });

  const marks = watch("marksObtained");
  const hasMarks = typeof marks === "number" && Number.isFinite(marks);
  const late = isLate(a.dueDate, sub.submittedAt);

  async function save(v: GradeFormInput, goNext: boolean) {
    if (v.marksObtained > a.totalMarks) {
      setError("marksObtained", { message: `Marks cannot exceed ${a.totalMarks}` });
      return;
    }
    setBusy(goNext ? "next" : "save");
    try {
      await api(`/api/submissions/${sub._id}`, { method: "PUT", body: v });
      toast.success(`Evaluation saved for ${student.name}`);
      onSaved();
      if (goNext) {
        const { data } = await api<SubmissionDTO[]>(
          `/api/submissions${qs({ assignmentId: a._id, status: "submitted", sort: "submittedAt", limit: 5 })}`,
        );
        const next = data.find((s) => s._id !== sub._id);
        if (next) {
          router.push(`/teacher/assignments/${a._id}/submissions/${next._id}`);
        } else {
          toast.info("All submissions are evaluated");
          router.push(`/teacher/assignments/${a._id}`);
        }
      }
    } catch (e) {
      if (e instanceof ApiClientError) {
        const msg = e.fields?.marksObtained?.[0];
        if (msg) setError("marksObtained", { message: msg });
        toast.error(e.message);
      } else toast.error("Could not save the evaluation. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
          <div>
            <h2 className="text-lg font-semibold">{student.name}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
              <Mail className="h-3.5 w-3.5" aria-hidden /> {student.email}
            </p>
          </div>
          <StatusBadge status={sub.status} late={late} />
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <Clock className="h-3.5 w-3.5" aria-hidden /> Submitted {fmtDateTime(sub.submittedAt)}
          {late && <Badge tone="warning">After deadline</Badge>}
        </p>
        <h3 className="mb-2 mt-5 text-xs font-medium uppercase tracking-wide text-muted">Student answer</h3>
        <div className="max-h-[60vh] overflow-y-auto rounded-xl bg-bg p-4">
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{sub.answer}</p>
        </div>
      </Card>

      <Card className="h-fit lg:sticky lg:top-24">
        <h2 className="text-base font-semibold">Evaluation</h2>
        <p className="mt-0.5 text-xs text-muted">
          {a.title} · out of {a.totalMarks} marks
        </p>
        <form onSubmit={handleSubmit((v) => save(v, false))} noValidate className="mt-5 space-y-4">
          <Field label={`Marks obtained (0 to ${a.totalMarks})`} error={errors.marksObtained?.message}>
            <Input
              type="number"
              inputMode="decimal"
              step="0.5"
              min={0}
              max={a.totalMarks}
              invalid={!!errors.marksObtained}
              {...register("marksObtained", { valueAsNumber: true })}
            />
          </Field>
          {hasMarks && marks <= a.totalMarks && marks >= 0 && (
            <p className="text-xs text-muted" aria-live="polite">
              That is <span className="font-semibold text-fg">{percent(marks, a.totalMarks)}%</span>
            </p>
          )}
          <Field label="Feedback for the student" error={errors.teacherFeedback?.message} hint="Optional, but students value specific comments.">
            <Textarea rows={6} invalid={!!errors.teacherFeedback} placeholder="What went well? What should be improved?" {...register("teacherFeedback")} />
          </Field>
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <Button type="submit" loading={busy === "save"} disabled={busy === "next"}>
              {sub.status === "graded" ? "Update evaluation" : "Save evaluation"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              loading={busy === "next"}
              disabled={busy === "save"}
              onClick={handleSubmit((v) => save(v, true))}
            >
              Save and open next
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default function EvaluationPanel({ assignmentId, submissionId }: { assignmentId: string; submissionId: string }) {
  const { data, loading, error, reload } = useFetch<SubmissionDTO>(`/api/submissions/${submissionId}`);
  const a = data && typeof data.assignmentId === "object" ? data.assignmentId : null;
  const student = data && typeof data.studentId === "object" ? data.studentId : null;

  return (
    <>
      <Link href={`/teacher/assignments/${assignmentId}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to submissions
      </Link>
      <PageHeader title="Evaluate submission" subtitle={a ? `${a.title} · ${a.subject} · Class ${a.className}` : undefined} />
      {loading && !data ? (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]" aria-busy="true">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      ) : error || !data || !a || !student ? (
        <Card>
          <EmptyState
            title="Submission unavailable"
            text={error ?? "It may have been removed or belongs to another teacher's assignment."}
            action={<Button onClick={reload}>Retry</Button>}
          />
        </Card>
      ) : (
        <Inner key={data._id} sub={data} a={a} student={student} onSaved={reload} />
      )}
    </>
  );
}
