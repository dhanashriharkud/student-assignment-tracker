"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertTriangle, ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import Modal from "./Modal";
import { DeadlinePill, StatusBadge } from "./StatusBadge";
import { Badge, Button, Card, EmptyState, Field, PageHeader, Skeleton, Textarea } from "./ui";
import { ApiClientError, api, useFetch } from "@/hooks/useApi";
import { fmtDateTime } from "@/lib/utils";
import { answerFormSchema, type AnswerFormInput } from "@/lib/validators";
import type { AssignmentDTO } from "@/types";

const MAX = 10000;

function SubmitInner({ a }: { a: AssignmentDTO }) {
  const existing = a.submission ?? null;
  const graded = existing?.status === "graded";
  const pastDue = new Date(a.dueDate).getTime() < Date.now();

  const [pending, setPending] = useState<AnswerFormInput | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<{ at: string; edited: boolean } | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<AnswerFormInput>({
    resolver: zodResolver(answerFormSchema),
    defaultValues: { answer: existing?.answer ?? "" },
  });
  const length = watch("answer")?.length ?? 0;

  async function send() {
    if (!pending) return;
    setSaving(true);
    try {
      // First submission creates the record; later edits (until graded) update it.
      const res = existing
        ? await api<{ submittedAt: string }>(`/api/submissions/${existing._id}`, {
            method: "PUT",
            body: { answer: pending.answer },
          })
        : await api<{ submittedAt: string }>("/api/submissions", {
            method: "POST",
            body: { assignmentId: a._id, answer: pending.answer },
          });
      setDone({ at: res.data.submittedAt, edited: !!existing });
      toast.success(existing ? "Your answer was updated" : "Assignment submitted");
    } catch (e) {
      if (e instanceof ApiClientError) {
        const msg = e.fields?.answer?.[0];
        if (msg) setError("answer", { message: msg });
        toast.error(e.message);
      } else toast.error("Could not submit. Please try again.");
    } finally {
      setSaving(false);
      setPending(null);
    }
  }

  const summary = (
    <Card className="mb-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="primary">{a.subject}</Badge>
        <Badge>Class {a.className}</Badge>
        <Badge>{a.totalMarks} marks</Badge>
        <DeadlinePill dueDate={a.dueDate} done={!!existing} />
      </div>
      <h2 className="mt-3 text-lg font-semibold">{a.title}</h2>
      <p className="mt-1 text-xs text-muted">Deadline: {fmtDateTime(a.dueDate)}</p>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-medium text-primary">Show instructions</summary>
        <p className="mt-2 whitespace-pre-wrap text-muted">{a.description}</p>
      </details>
    </Card>
  );

  if (done) {
    return (
      <>
        {summary}
        <Card className="text-center" role="status">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="h-7 w-7" aria-hidden />
          </div>
          <h2 className="text-xl font-semibold">{done.edited ? "Answer updated" : "Submission confirmed"}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Received on {fmtDateTime(done.at)}.{" "}
            {new Date(done.at).getTime() > new Date(a.dueDate).getTime() && "It is marked as late. "}
            You can edit your answer until your teacher grades it.
          </p>
          <div className="mt-4 flex justify-center">
            <StatusBadge status="submitted" late={new Date(done.at).getTime() > new Date(a.dueDate).getTime()} />
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link
              href={`/student/assignments/${a._id}`}
              className="inline-flex h-10 items-center rounded-xl bg-gradient-to-r from-primary to-accent px-4 text-sm font-medium text-white shadow-sm hover:shadow-lift"
            >
              View submission
            </Link>
            <Link
              href="/student/assignments"
              className="inline-flex h-10 items-center rounded-xl border border-line bg-card px-4 text-sm font-medium hover:bg-bg"
            >
              All assignments
            </Link>
          </div>
        </Card>
      </>
    );
  }

  if (graded) {
    return (
      <>
        {summary}
        <Card>
          <EmptyState
            title="This submission has been graded"
            text="Graded work is locked and can no longer be edited. You can view your marks and feedback on the assignment page."
            action={
              <Link
                href={`/student/assignments/${a._id}`}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-card px-4 text-sm font-medium hover:bg-bg"
              >
                <Lock className="h-4 w-4" aria-hidden /> View marks and feedback
              </Link>
            }
          />
        </Card>
      </>
    );
  }

  return (
    <>
      {summary}
      {pastDue && !existing && (
        <div role="alert" className="mb-4 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          The deadline has passed. You can still submit, but your work will be marked late.
        </div>
      )}
      <Card>
        <form onSubmit={handleSubmit((v) => setPending(v))} noValidate className="space-y-4">
          <Field
            label="Your answer"
            error={errors.answer?.message}
            hint={existing ? "You are editing your earlier submission." : "Write your full answer below."}
          >
            <Textarea rows={12} className="min-h-[260px]" invalid={!!errors.answer} placeholder="Type your answer here…" {...register("answer")} />
          </Field>
          <p className={`text-right text-xs ${length > MAX ? "text-danger" : "text-muted"}`} aria-live="polite">
            {length.toLocaleString()} / {MAX.toLocaleString()} characters
          </p>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Link
              href={`/student/assignments/${a._id}`}
              className="inline-flex h-10 items-center rounded-xl border border-line bg-card px-4 text-sm font-medium hover:bg-bg"
            >
              Cancel
            </Link>
            <Button type="submit">{existing ? "Save changes" : "Submit answer"}</Button>
          </div>
        </form>
      </Card>

      <Modal open={!!pending} onClose={() => !saving && setPending(null)} title={existing ? "Save your changes?" : "Submit your answer?"} className="sm:max-w-md">
        <p className="text-sm text-muted">
          {existing
            ? "Your updated answer replaces the earlier one."
            : "Your teacher will be able to read and grade it. You can still edit it until it is graded."}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setPending(null)} disabled={saving}>
            Review again
          </Button>
          <Button onClick={send} loading={saving}>
            {existing ? "Save" : "Confirm and submit"}
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default function SubmissionForm({ id }: { id: string }) {
  const { data, loading, error, reload } = useFetch<AssignmentDTO>(`/api/assignments/${id}`);
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/student/assignments/${id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to assignment
      </Link>
      <PageHeader title="Submit assignment" subtitle="Review the details, write your answer and confirm." />
      {loading && !data ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : error || !data ? (
        <Card>
          <EmptyState
            title="Assignment unavailable"
            text={error ?? "It may have been removed or belongs to another class."}
            action={<Button onClick={reload}>Retry</Button>}
          />
        </Card>
      ) : (
        <SubmitInner a={data} />
      )}
    </div>
  );
}
