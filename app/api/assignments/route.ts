import { NextRequest } from "next/server";
import { ApiError, escapeRegex, handle, ok, paging, parseBody } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { assignmentCreateSchema } from "@/lib/validators";
import Assignment from "@/models/Assignment";
import ClassModel from "@/models/Class";
import Submission from "@/models/Submission";
import User from "@/models/User";

export const GET = handle(async (req: NextRequest) => {
  const s = await requireAuth();
  await connectDB();
  const sp = req.nextUrl.searchParams;
  const { page, limit, skip, sort } = paging(sp, ["createdAt", "dueDate", "title", "totalMarks"]);
  const now = new Date();

  const filter: Record<string, unknown> = {};
  // Scope by role: teachers see their own, students only their class, admins everything.
  if (s.role === "teacher") filter.teacherId = s.id;
  if (s.role === "student") filter.className = s.className;

  const subject = sp.get("subject");
  if (subject) filter.subject = subject;
  const cls = sp.get("className");
  if (cls && s.role !== "student") filter.className = cls;
  const q = sp.get("q")?.trim();
  if (q) filter.title = new RegExp(escapeRegex(q), "i");

  const due: Record<string, Date> = {};
  const dueBefore = sp.get("dueBefore");
  if (dueBefore && !Number.isNaN(Date.parse(dueBefore))) due.$lte = new Date(dueBefore);

  const status = sp.get("status");
  if (s.role === "student" && status) {
    const mine = await Submission.find({ studentId: s.id }).select("assignmentId status").lean();
    const all = mine.map((m) => m.assignmentId);
    if (status === "submitted" || status === "graded") {
      filter._id = { $in: mine.filter((m) => m.status === status).map((m) => m.assignmentId) };
    } else if (status === "pending" || status === "overdue") {
      filter._id = { $nin: all };
      if (status === "pending") due.$gte = now;
      else due.$lt = now;
    }
  } else if (s.role !== "student" && (status === "active" || status === "closed")) {
    if (status === "active") due.$gte = now;
    else due.$lt = now;
  }
  if (Object.keys(due).length) filter.dueDate = due;

  const [items, total] = await Promise.all([
    Assignment.find(filter).sort(sort).skip(skip).limit(limit).populate("teacherId", "name").lean(),
    Assignment.countDocuments(filter),
  ]);
  const ids = items.map((a) => a._id);

  let data: unknown[];
  if (s.role === "student") {
    const subs = await Submission.find({ studentId: s.id, assignmentId: { $in: ids } })
      .select("assignmentId status submittedAt marksObtained teacherFeedback")
      .lean();
    const map = new Map(subs.map((x) => [String(x.assignmentId), x]));
    data = items.map((a) => ({ ...a, submission: map.get(String(a._id)) ?? null }));
  } else {
    const [grouped, sizes] = await Promise.all([
      Submission.aggregate([
        { $match: { assignmentId: { $in: ids } } },
        {
          $group: {
            _id: "$assignmentId",
            total: { $sum: 1 },
            graded: { $sum: { $cond: [{ $eq: ["$status", "graded"] }, 1, 0] } },
          },
        },
      ]),
      User.aggregate([
        { $match: { role: "student", isActive: true } },
        { $group: { _id: "$className", n: { $sum: 1 } } },
      ]),
    ]);
    const g = new Map(grouped.map((x) => [String(x._id), x]));
    const sz = new Map<string, number>(sizes.map((x) => [x._id as string, x.n as number]));
    data = items.map((a) => ({
      ...a,
      counts: {
        total: g.get(String(a._id))?.total ?? 0,
        graded: g.get(String(a._id))?.graded ?? 0,
        students: sz.get(a.className) ?? 0,
      },
    }));
  }
  return ok(data, { meta: { page, limit, total } });
});

export const POST = handle(async (req: NextRequest) => {
  const s = await requireAuth(["teacher"]);
  const input = await parseBody(req, assignmentCreateSchema);
  await connectDB();
  if (!(await ClassModel.exists({ label: input.className }))) {
    throw new ApiError(400, "VALIDATION", "Selected class does not exist", { className: ["Select a valid class"] });
  }
  // teacherId always comes from the session, never from the request body.
  const created = await Assignment.create({ ...input, teacherId: s.id });
  return ok(created, { status: 201 });
});
