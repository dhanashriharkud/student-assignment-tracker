import { NextRequest } from "next/server";
import { ApiError, assertId, forbidden, handle, notFound, ok, parseBody } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { assignmentUpdateSchema } from "@/lib/validators";
import Assignment from "@/models/Assignment";
import ClassModel from "@/models/Class";
import Submission from "@/models/Submission";
import User from "@/models/User";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const s = await requireAuth();
  assertId(id, "Assignment");
  await connectDB();
  const a = await Assignment.findById(id).populate("teacherId", "name").lean();
  if (!a) notFound("Assignment");

  const ownerId = String((a.teacherId as unknown as { _id: unknown })._id);
  if (s.role === "teacher" && ownerId !== s.id) forbidden();
  // Students only see assignments of their own class (404 so existence is not revealed).
  if (s.role === "student" && a.className !== s.className) notFound("Assignment");

  if (s.role === "student") {
    const submission = await Submission.findOne({ assignmentId: id, studentId: s.id })
      .select("assignmentId status submittedAt marksObtained teacherFeedback answer")
      .lean();
    return ok({ ...a, submission });
  }
  const [grouped, students] = await Promise.all([
    Submission.aggregate([
      { $match: { assignmentId: a._id } },
      { $group: { _id: null, total: { $sum: 1 }, graded: { $sum: { $cond: [{ $eq: ["$status", "graded"] }, 1, 0] } } } },
    ]),
    User.countDocuments({ role: "student", isActive: true, className: a.className }),
  ]);
  return ok({ ...a, counts: { total: grouped[0]?.total ?? 0, graded: grouped[0]?.graded ?? 0, students } });
});

export const PUT = handle(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const s = await requireAuth(["teacher"]);
  assertId(id, "Assignment");
  const input = await parseBody(req, assignmentUpdateSchema);
  await connectDB();
  const a = await Assignment.findById(id);
  if (!a) notFound("Assignment");
  if (String(a.teacherId) !== s.id) forbidden("You can only edit your own assignments");

  if (!(await ClassModel.exists({ label: input.className }))) {
    throw new ApiError(400, "VALIDATION", "Selected class does not exist", { className: ["Select a valid class"] });
  }
  const top = await Submission.findOne({ assignmentId: id, marksObtained: { $ne: null } })
    .sort({ marksObtained: -1 })
    .select("marksObtained")
    .lean();
  if (top?.marksObtained != null && input.totalMarks < top.marksObtained) {
    throw new ApiError(400, "VALIDATION", `Total marks cannot be below ${top.marksObtained}, which is already awarded`, {
      totalMarks: [`Must be at least ${top.marksObtained}`],
    });
  }
  if (input.className !== a.className && (await Submission.exists({ assignmentId: id }))) {
    throw new ApiError(409, "HAS_LINKED_RECORDS", "The class cannot be changed after students have submitted", {
      className: ["Locked because submissions exist"],
    });
  }
  a.set(input);
  await a.save();
  return ok(a);
});

export const DELETE = handle(async (_req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const s = await requireAuth(["teacher", "admin"]);
  assertId(id, "Assignment");
  await connectDB();
  const a = await Assignment.findById(id);
  if (!a) notFound("Assignment");
  if (s.role === "teacher" && String(a.teacherId) !== s.id) forbidden("You can only delete your own assignments");

  // Cascade: submissions cannot outlive their assignment.
  const removed = await Submission.deleteMany({ assignmentId: id });
  await a.deleteOne();
  return ok({ deleted: true, submissionsRemoved: removed.deletedCount });
});
