"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Award, CalendarDays, ClipboardCheck, Mail, Percent, School } from "lucide-react";
import { Bars, ChartCard, TrendLine } from "./Charts";
import DashboardCard from "./DashboardCard";
import DataTable, { type Column } from "./DataTable";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Skeleton } from "./ui";
import { ApiClientError, api, useFetch } from "@/hooks/useApi";
import { fmtDate, initials } from "@/lib/utils";
import { passwordRule } from "@/lib/validators";
import type { HistoryItem, UserDTO } from "@/types";

const profileSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
    currentPassword: z.string().optional(),
    newPassword: z.string().optional(),
    confirmPassword: z.string().optional(),
  })
  .superRefine((d, ctx) => {
    if (!d.newPassword) return;
    const rule = passwordRule.safeParse(d.newPassword);
    if (!rule.success) ctx.addIssue({ code: "custom", path: ["newPassword"], message: rule.error.issues[0]!.message });
    if (!d.currentPassword) ctx.addIssue({ code: "custom", path: ["currentPassword"], message: "Enter your current password" });
    if (d.newPassword !== d.confirmPassword) ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "Passwords do not match" });
  });
type ProfileForm = z.infer<typeof profileSchema>;

function EditProfile({ user }: { user: UserDTO }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(v: ProfileForm) {
    try {
      const body: Record<string, string> = { name: v.name };
      if (v.newPassword) {
        body.password = v.newPassword;
        body.currentPassword = v.currentPassword ?? "";
      }
      await api(`/api/users/${user._id}`, { method: "PUT", body });
      toast.success(v.newPassword ? "Profile and password updated" : "Profile updated");
      reset({ name: v.name, currentPassword: "", newPassword: "", confirmPassword: "" });
      router.refresh(); // refresh the name shown in the top bar
    } catch (e) {
      if (e instanceof ApiClientError) {
        for (const [field, msgs] of Object.entries(e.fields ?? {})) {
          if (msgs?.[0]) setError(field as keyof ProfileForm, { message: msgs[0] });
        }
        toast.error(e.message);
      } else toast.error("Could not update your profile. Please try again.");
    }
  }

  return (
    <Card>
      <h2 className="text-base font-semibold">Edit profile</h2>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-4">
        <Field label="Full name" error={errors.name?.message}>
          <Input autoComplete="name" invalid={!!errors.name} {...register("name")} />
        </Field>
        <div className="border-t border-line pt-4">
          <p className="mb-3 text-sm font-medium">Change password</p>
          <div className="space-y-4">
            <Field label="Current password" error={errors.currentPassword?.message}>
              <Input type="password" autoComplete="current-password" invalid={!!errors.currentPassword} {...register("currentPassword")} />
            </Field>
            <Field label="New password" hint="At least 8 characters with a letter and a number." error={errors.newPassword?.message}>
              <Input type="password" autoComplete="new-password" invalid={!!errors.newPassword} {...register("newPassword")} />
            </Field>
            <Field label="Confirm new password" error={errors.confirmPassword?.message}>
              <Input type="password" autoComplete="new-password" invalid={!!errors.confirmPassword} {...register("confirmPassword")} />
            </Field>
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

function percentTone(p: number) {
  if (p >= 75) return "success" as const;
  if (p >= 50) return "primary" as const;
  if (p >= 35) return "warning" as const;
  return "danger" as const;
}

function Performance({ user, self }: { user: UserDTO; self: boolean }) {
  const perf = user.performance;
  if (!perf) return null;
  const rows = [...perf.history].reverse().map((h) => ({ ...h, _id: h.id }));

  const columns: Column<HistoryItem & { _id: string }>[] = [
    {
      key: "title",
      header: "Assignment",
      cell: (h) =>
        self ? (
          <Link href={`/student/assignments/${h.assignmentId}`} className="font-medium hover:text-primary hover:underline">
            {h.title}
          </Link>
        ) : (
          <span className="font-medium">{h.title}</span>
        ),
    },
    { key: "subject", header: "Subject", cell: (h) => <Badge tone="primary">{h.subject}</Badge> },
    { key: "date", header: "Submitted", cell: (h) => <span className="text-muted">{fmtDate(h.submittedAt)}</span> },
    { key: "marks", header: "Marks", cell: (h) => `${h.marks} / ${h.total}` },
    { key: "percent", header: "Score", cell: (h) => <Badge tone={percentTone(h.percent)}>{h.percent}%</Badge> },
    {
      key: "feedback",
      header: "Teacher feedback",
      cell: (h) =>
        h.feedback ? (
          <span className="line-clamp-2 max-w-xs text-left text-muted" title={h.feedback}>
            {h.feedback}
          </span>
        ) : (
          <span className="text-muted">-</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <DashboardCard label="Graded assignments" value={perf.gradedCount} icon={ClipboardCheck} tone="primary" />
        <DashboardCard label="Average score" value={perf.avgPercent} suffix="%" decimals={1} icon={Percent} tone="success" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Score progress" subtitle="Percentage on each graded assignment, oldest to newest">
          <TrendLine data={perf.history.map((h) => ({ label: h.title, percent: h.percent }))} xKey="label" yKey="percent" unit="%" domain={[0, 100]} />
        </ChartCard>
        <ChartCard title="Average by subject" subtitle="Across graded work">
          <Bars data={perf.bySubject.map((s) => ({ subject: s.subject, avg: s.avg }))} xKey="subject" yKey="avg" unit="%" domain={[0, 100]} />
        </ChartCard>
      </div>
      <Card className="p-0">
        <div className="border-b border-line p-4">
          <h2 className="text-base font-semibold">Assignment history</h2>
          <p className="text-xs text-muted">Every graded assignment with marks and teacher feedback</p>
        </div>
        <DataTable columns={columns} rows={rows} empty={{ title: "No graded work yet", text: "Marks and feedback appear here after evaluation." }} />
      </Card>
    </div>
  );
}

/**
 * Profile page for any role. `self` shows the edit form; an admin viewing a student passes self={false}.
 */
export default function ProfileView({ userId, self, backHref }: { userId: string; self: boolean; backHref?: string }) {
  const { data: user, loading, error, reload } = useFetch<UserDTO>(`/api/users/${userId}`);

  return (
    <>
      {backHref && (
        <Link href={backHref} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back
        </Link>
      )}
      <PageHeader title={self ? "My profile" : "Student profile"} subtitle={self ? "Your account details and progress" : undefined} />
      {loading && !user ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : error || !user ? (
        <Card>
          <EmptyState title="Profile unavailable" text={error} action={<Button onClick={reload}>Retry</Button>} />
        </Card>
      ) : (
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-center gap-5">
              <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary to-accent font-display text-2xl font-bold text-white shadow-lift">
                {initials(user.name)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-bold">{user.name}</h2>
                  <Badge tone="primary" className="capitalize">
                    {user.role}
                  </Badge>
                  <Badge tone={user.isActive ? "success" : "danger"}>{user.isActive ? "Active" : "Inactive"}</Badge>
                </div>
                <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                  <div className="flex items-center gap-1.5">
                    <dt className="sr-only">Email</dt>
                    <Mail className="h-4 w-4" aria-hidden />
                    <dd>{user.email}</dd>
                  </div>
                  {user.className && (
                    <div className="flex items-center gap-1.5">
                      <dt className="sr-only">Class</dt>
                      <School className="h-4 w-4" aria-hidden />
                      <dd>Class {user.className}</dd>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <dt className="sr-only">Member since</dt>
                    <CalendarDays className="h-4 w-4" aria-hidden />
                    <dd>Joined {fmtDate(user.createdAt)}</dd>
                  </div>
                </dl>
              </div>
              {user.role === "student" && user.performance && (
                <div className="flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2 text-primary">
                  <Award className="h-5 w-5" aria-hidden />
                  <span className="text-sm font-semibold">{user.performance.avgPercent}% average</span>
                </div>
              )}
            </div>
          </Card>

          {self && <EditProfile user={user} />}
          {user.role === "student" && <Performance user={user} self={self} />}
        </div>
      )}
    </>
  );
}
