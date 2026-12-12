import { NextRequest } from "next/server";
import { ApiError, assertId, escapeRegex, handle, ok, paging, parseBody } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { submissionCreateSchema } from "@/lib/validators";
import Assignment from "@/models/Assignment";
import Submission from "@/models/Submission";
import User from "@/models/User";

export const GET = handle(async (req: NextRequest) => {
  const s = await requireAuth();
  await connectDB();
  const sp = req.nextUrl.searchParams;
  const { page, limit, skip, sort } = paging(sp, ["submittedAt", "marksObtained", "status", "updatedAt"], "-submittedAt");

  const filter: Record<string, unknown> = {};
  const assignmentId = sp.get("assignmentId");
  if (assignmentId) {
    assertId(assignmentId, "Assignment");
    filter.assignmentId = assignmentId;
  }
  const status = sp.get("status");
  if (status === "submitted" || status === "graded") filter.status = status;

  if (s.role === "student") {
    filter.studentId = s.id; // forced from the session
  } else if (s.role === "teacher") {
    const owned = await Assignment.find({ teacherId: s.id }).distinct("_id");
    if (assignmentId && !owned.some((o) => String(o) === assignmentId)) {
      throw new ApiError(403, "FORBIDDEN", "You do not have access to this assignment's submissions");
    }
    if (!assignmentId) filter.assignmentId = { $in: owned };
  }

  const q = sp.get("q")?.trim();
  if (q && s.role !== "student") {
    const ids = await User.find({ role: "student", name: new RegExp(escapeRegex(q), "i") }).distinct("_id");
    filter.studentId = { $in: ids };
  }

  const [items, total] = await Promise.all([
    Submission.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("studentId", "name email className")
      .populate("assignmentId", "title subject className dueDate totalMarks")
      .lean(),
    Submission.countDocuments(filter),
  ]);
  return ok(items, { meta: { page, limit, total } });
});

export const POST = handle(async (req: NextRequest) => {
  const s = await requireAuth(["student"]);
  const { assignmentId, answer } = await parseBody(req, submissionCreateSchema);
  await connectDB();

  const a = await Assignment.findById(assignmentId).lean();
  // Students may only submit to assignments of their own class.
  if (!a || a.className !== s.className) throw new ApiError(404, "NOT_FOUND", "Assignment not found");

  if (await Submission.exists({ assignmentId, studentId: s.id })) {
    throw new ApiError(
      409,
      "DUPLICATE",
      "You have already submitted this assignment. You can edit your answer until it is graded.",
    );
  }
  const created = await Submission.create({ assignmentId, studentId: s.id, answer });
  return ok(created, { status: 201 });
});
