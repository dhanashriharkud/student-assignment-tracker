import Assignment from "@/models/Assignment";
import ClassModel from "@/models/Class";
import Submission from "@/models/Submission";
import User from "@/models/User";
import type { Activity, HistoryItem, StudentPerformance } from "@/types";

const pct = (marks: number, total: number) => (total > 0 ? Math.round((marks / total) * 1000) / 10 : 0);
const avg = (nums: number[]) => (nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : 0);
const weekStart = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};
const label = (d: Date) => d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

/** Graded history, average and per-subject averages for one student. */
export async function studentPerformance(studentId: string): Promise<StudentPerformance> {
  const subs = await Submission.find({ studentId, status: "graded" }).sort({ submittedAt: 1 }).lean();
  const assignments = await Assignment.find({ _id: { $in: subs.map((s) => s.assignmentId) } }).lean();
  const byId = new Map(assignments.map((a) => [String(a._id), a]));
  const history: HistoryItem[] = [];
  for (const s of subs) {
    const a = byId.get(String(s.assignmentId));
    if (!a || s.marksObtained == null) continue;
    history.push({
      id: String(s._id),
      assignmentId: String(a._id),
      title: a.title,
      subject: a.subject,
      marks: s.marksObtained,
      total: a.totalMarks,
      percent: pct(s.marksObtained, a.totalMarks),
      submittedAt: s.submittedAt.toISOString(),
      feedback: s.teacherFeedback || undefined,
    });
  }
  const groups = new Map<string, number[]>();
  for (const h of history) groups.set(h.subject, [...(groups.get(h.subject) ?? []), h.percent]);
  return {
    gradedCount: history.length,
    avgPercent: avg(history.map((h) => h.percent)),
    history,
    bySubject: [...groups.entries()].map(([subject, v]) => ({ subject, avg: avg(v) })),
  };
}

export async function studentStats(studentId: string, className: string) {
  const now = new Date();
  const subs = await Submission.find({ studentId }).lean();
  const assignments = await Assignment.find({ className }).sort({ dueDate: 1 }).lean();
  const done = new Set(subs.map((s) => String(s.assignmentId)));
  const open = assignments.filter((a) => !done.has(String(a._id)));
  const pendingList = open.filter((a) => a.dueDate >= now);
  const performance = await studentPerformance(studentId);
  const latest = [...performance.history].reverse().find((h) => h.feedback);
  return {
    totalAssignments: assignments.length,
    pending: pendingList.length,
    overdue: open.length - pendingList.length,
    submitted: subs.filter((s) => s.status === "submitted").length,
    graded: subs.filter((s) => s.status === "graded").length,
    avgPercent: performance.avgPercent,
    performance: performance.history.map((h) => ({ label: h.title, percent: h.percent, date: h.submittedAt })),
    bySubject: performance.bySubject,
    dueSoon: pendingList.slice(0, 5).map((a) => ({
      _id: String(a._id),
      title: a.title,
      subject: a.subject,
      dueDate: a.dueDate.toISOString(),
      totalMarks: a.totalMarks,
    })),
    latestFeedback: latest ? { title: latest.title, percent: latest.percent, feedback: latest.feedback } : null,
  };
}

export async function teacherStats(teacherId: string) {
  const now = new Date();
  const week = new Date(now.getTime() + 7 * 864e5);
  const assignments = await Assignment.find({ teacherId }).sort({ createdAt: -1 }).lean();
  const ids = assignments.map((a) => a._id);
  const subs = await Submission.find({ assignmentId: { $in: ids } }).lean();
  const byId = new Map(assignments.map((a) => [String(a._id), a]));
  const graded = subs.filter((s) => s.status === "graded" && s.marksObtained != null);
  const percents = graded.map((s) => pct(s.marksObtained!, byId.get(String(s.assignmentId))!.totalMarks));

  const perAssignment = assignments
    .slice(0, 8)
    .reverse()
    .map((a) => {
      const p = graded
        .filter((s) => String(s.assignmentId) === String(a._id))
        .map((s) => pct(s.marksObtained!, a.totalMarks));
      return { label: a.title.length > 14 ? `${a.title.slice(0, 13)}…` : a.title, avg: avg(p), submissions: p.length };
    });

  const recent = await Submission.find({ assignmentId: { $in: ids } })
    .sort({ submittedAt: -1 })
    .limit(6)
    .populate("studentId", "name")
    .lean();

  return {
    totalAssignments: assignments.length,
    activeAssignments: assignments.filter((a) => a.dueDate >= now).length,
    pendingSubmissions: subs.filter((s) => s.status === "submitted").length,
    evaluated: graded.length,
    avgPercent: avg(percents),
    dueThisWeek: assignments.filter((a) => a.dueDate >= now && a.dueDate <= week).length,
    perAssignment,
    recentSubmissions: recent.map((s) => {
      const a = byId.get(String(s.assignmentId));
      const st = s.studentId as unknown as { _id: unknown; name: string } | null;
      return {
        _id: String(s._id),
        assignmentId: String(s.assignmentId),
        assignmentTitle: a?.title ?? "Assignment",
        studentName: st?.name ?? "Student",
        status: s.status,
        submittedAt: s.submittedAt.toISOString(),
      };
    }),
    upcoming: assignments
      .filter((a) => a.dueDate >= now)
      .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
      .slice(0, 5)
      .map((a) => ({
        _id: String(a._id),
        title: a.title,
        className: a.className,
        dueDate: a.dueDate.toISOString(),
      })),
  };
}

export async function adminStats() {
  const since = weekStart(new Date(Date.now() - 7 * 7 * 864e5));
  const [students, teachers, admins, activeUsers, inactiveUsers, classes, assignments, submissions] = await Promise.all([
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "teacher" }),
    User.countDocuments({ role: "admin" }),
    User.countDocuments({ isActive: true }),
    User.countDocuments({ isActive: false }),
    ClassModel.countDocuments(),
    Assignment.countDocuments(),
    Submission.countDocuments(),
  ]);

  const recentSubs = await Submission.find({ submittedAt: { $gte: since } }).select("submittedAt").lean();
  const weeks = new Map<number, number>();
  for (let i = 0; i < 8; i++) weeks.set(since.getTime() + i * 7 * 864e5, 0);
  for (const s of recentSubs) {
    const k = weekStart(s.submittedAt).getTime();
    if (weeks.has(k)) weeks.set(k, (weeks.get(k) ?? 0) + 1);
  }
  const submissionsPerWeek = [...weeks.entries()].map(([t, count]) => ({ label: label(new Date(t)), count }));

  const graded = await Submission.find({ status: "graded" }).populate("assignmentId", "className totalMarks").lean();
  const classGroups = new Map<string, number[]>();
  for (const s of graded) {
    const a = s.assignmentId as unknown as { className: string; totalMarks: number } | null;
    if (!a || s.marksObtained == null) continue;
    classGroups.set(a.className, [...(classGroups.get(a.className) ?? []), pct(s.marksObtained, a.totalMarks)]);
  }
  const avgScorePerClass = [...classGroups.entries()].map(([label, v]) => ({ label, avg: avg(v) }));

  const [newUsers, newAssignments, newSubs] = await Promise.all([
    User.find().sort({ createdAt: -1 }).limit(5).select("name role createdAt").lean(),
    Assignment.find().sort({ createdAt: -1 }).limit(5).populate("teacherId", "name").lean(),
    Submission.find().sort({ submittedAt: -1 }).limit(5).populate("studentId", "name").populate("assignmentId", "title").lean(),
  ]);
  const activities: Activity[] = [
    ...newUsers.map((u) => ({
      id: `u${u._id}`,
      type: "user" as const,
      text: `${u.name} joined as ${u.role}`,
      at: u.createdAt.toISOString(),
    })),
    ...newAssignments.map((a) => ({
      id: `a${a._id}`,
      type: "assignment" as const,
      text: `${(a.teacherId as unknown as { name?: string } | null)?.name ?? "A teacher"} created "${a.title}"`,
      at: a.createdAt.toISOString(),
    })),
    ...newSubs.map((s) => ({
      id: `s${s._id}`,
      type: "submission" as const,
      text: `${(s.studentId as unknown as { name?: string } | null)?.name ?? "A student"} submitted "${
        (s.assignmentId as unknown as { title?: string } | null)?.title ?? "an assignment"
      }"`,
      at: s.submittedAt.toISOString(),
    })),
  ]
    .sort((a, b) => +new Date(b.at) - +new Date(a.at))
    .slice(0, 8);

  return {
    students,
    teachers,
    classes,
    assignments,
    submissions,
    activeUsers,
    inactiveUsers,
    usersByRole: [
      { name: "Students", value: students },
      { name: "Teachers", value: teachers },
      { name: "Admins", value: admins },
    ],
    submissionsPerWeek,
    avgScorePerClass,
    activities,
  };
}
