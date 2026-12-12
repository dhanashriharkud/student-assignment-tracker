import { NextRequest } from "next/server";
import { ApiError, assertId, forbidden, handle, notFound, ok, parseBody } from "@/lib/api";
import { requireAuth, type Session } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { answerUpdateSchema, gradeSchema } from "@/lib/validators";
import Assignment from "@/models/Assignment";
import Submission from "@/models/Submission";

type Ctx = { params: Promise<{ id: string }> };

async function load(id: string, s: Session) {
  assertId(id, "Submission");
  await connectDB();
  const sub = await Submission.findById(id);
  if (!sub) notFound("Submission");
  // Students can only reach their own submissions (404 hides other students' records).
  if (s.role === "student" && String(sub.studentId) !== s.id) notFound("Submission");
  const assignment = await Assignment.findById(sub.assignmentId);
  if (!assignment) notFound("Assignment");
  if (s.role === "teacher" && String(assignment.teacherId) !== s.id) forbidden();
  return { sub, assignment };
}

export const GET = handle(async (_req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const s = await requireAuth();
  const { sub } = await load(id, s);
  await sub.populate([
    { path: "studentId", select: "name email className" },
    { path: "assignmentId", select: "title description subject className dueDate totalMarks teacherId" },
  ]);
  return ok(sub);
});

export const PUT = handle(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const s = await requireAuth(["student", "teacher"]);
  const { sub, assignment } = await load(id, s);

  if (s.role === "student") {
    // Resubmission is allowed until the teacher grades the work.
    if (sub.status === "graded") {
      throw new ApiError(409, "LOCKED", "This submission has been graded and can no longer be edited");
    }
    const { answer } = await parseBody(req, answerUpdateSchema);
    sub.answer = answer;
    sub.submittedAt = new Date();
    await sub.save();
    return ok(sub);
  }

  const { marksObtained, teacherFeedback } = await parseBody(req, gradeSchema);
  if (marksObtained > assignment.totalMarks) {
    throw new ApiError(400, "VALIDATION", `Marks cannot exceed ${assignment.totalMarks}`, {
      marksObtained: [`Maximum is ${assignment.totalMarks}`],
    });
  }
  sub.marksObtained = marksObtained;
  sub.teacherFeedback = teacherFeedback;
  sub.status = "graded";
  await sub.save();
  return ok(sub);
});

export const DELETE = handle(async (_req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const s = await requireAuth(["student", "admin"]);
  const { sub } = await load(id, s);
  if (s.role === "student" && sub.status === "graded") {
    throw new ApiError(409, "LOCKED", "A graded submission cannot be withdrawn");
  }
  await sub.deleteOne();
  return ok({ deleted: true });
});
