import clsx, { type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export type Tone = "neutral" | "primary" | "success" | "warning" | "danger";
export type DisplayStatus = "pending" | "submitted" | "graded" | "overdue";

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export const fmtDate = (d?: string | Date | null) => (d ? dateFmt.format(new Date(d)) : "-");
export const fmtDateTime = (d?: string | Date | null) => (d ? dateTimeFmt.format(new Date(d)) : "-");

export const percent = (marks: number, total: number) => (total > 0 ? Math.round((marks / total) * 1000) / 10 : 0);

function span(ms: number) {
  const mins = Math.floor(ms / 60000);
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins % 60}m`;
  return `${Math.max(mins, 1)}m`;
}

/** Deadline pill text and colour: red when past due, amber under 48 hours, green otherwise. */
export function deadlineInfo(due: string | Date, now = Date.now()): { label: string; tone: Tone } {
  const diff = new Date(due).getTime() - now;
  if (diff < 0) return { label: `Overdue by ${span(-diff)}`, tone: "danger" };
  if (diff < 48 * 3600 * 1000) return { label: `Due in ${span(diff)}`, tone: "warning" };
  return { label: `Due in ${span(diff)}`, tone: "success" };
}

interface SubLike {
  status: "submitted" | "graded";
  submittedAt: string | Date;
}

/** Late and overdue are derived from dates, never stored, so they cannot go stale. */
export function statusOf(dueDate: string | Date, submission?: SubLike | null, now = Date.now()): DisplayStatus {
  if (submission) return submission.status === "graded" ? "graded" : "submitted";
  return new Date(dueDate).getTime() < now ? "overdue" : "pending";
}

export const isLate = (dueDate: string | Date, submittedAt: string | Date) =>
  new Date(submittedAt).getTime() > new Date(dueDate).getTime();

export function qs(params: Record<string, string | number | boolean | undefined | null>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
