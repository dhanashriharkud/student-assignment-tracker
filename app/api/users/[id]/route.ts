import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { ApiError, assertId, forbidden, handle, notFound, ok, parseBody } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { userUpdateSchema } from "@/lib/validators";
import { studentPerformance } from "@/services/stats";
import Assignment from "@/models/Assignment";
import ClassModel from "@/models/Class";
import Submission from "@/models/Submission";
import User from "@/models/User";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const session = await requireAuth();
  assertId(id, "User");
  if (session.role !== "admin" && session.id !== id) forbidden();
  await connectDB();
  const user = await User.findById(id).lean();
  if (!user) notFound("User");
  const performance = user.role === "student" ? await studentPerformance(id) : undefined;
  return ok({ ...user, performance });
});

export const PUT = handle(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const session = await requireAuth();
  assertId(id, "User");
  const isAdmin = session.role === "admin";
  if (!isAdmin && session.id !== id) forbidden();

  const input = await parseBody(req, userUpdateSchema);
  await connectDB();
  const user = await User.findById(id).select("+password");
  if (!user) notFound("User");

  // Non-admins may only change their own name and password (blocks role/isActive/className tampering).
  if (input.name) user.name = input.name;
  if (input.password) {
    // Changing your own password requires the current one, so a stolen session cannot lock you out.
    if (session.id === id) {
      const matches = input.currentPassword ? await bcrypt.compare(input.currentPassword, user.password) : false;
      if (!matches) {
        throw new ApiError(400, "VALIDATION", "Current password is incorrect", {
          currentPassword: ["Current password is incorrect"],
        });
      }
    }
    user.password = await bcrypt.hash(input.password, 12);
  }
  if (isAdmin) {
    if (input.email && input.email !== user.email) {
      if (await User.exists({ email: input.email, _id: { $ne: id } })) {
        throw new ApiError(409, "DUPLICATE", "A user with this email already exists", { email: ["Email already in use"] });
      }
      user.email = input.email;
    }
    if (input.className !== undefined && user.role === "student") {
      if (!(await ClassModel.exists({ label: input.className }))) {
        throw new ApiError(400, "VALIDATION", "Selected class does not exist", { className: ["Select a valid class"] });
      }
      user.className = input.className;
    }
    if (input.isActive !== undefined) {
      if (id === session.id && input.isActive === false) {
        throw new ApiError(400, "VALIDATION", "You cannot deactivate your own account");
      }
      user.isActive = input.isActive;
    }
  }
  await user.save();
  const { password: _p, ...rest } = user.toObject();
  return ok(rest);
});

export const DELETE = handle(async (_req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const session = await requireAuth(["admin"]);
  assertId(id, "User");
  if (id === session.id) throw new ApiError(400, "VALIDATION", "You cannot delete your own account");
  await connectDB();
  const user = await User.findById(id);
  if (!user) notFound("User");

  // A teacher who created assignments is kept (deactivate instead) so student work is never orphaned.
  if (user.role === "teacher" && (await Assignment.exists({ teacherId: id }))) {
    throw new ApiError(
      409,
      "HAS_LINKED_RECORDS",
      "This teacher has created assignments. Deactivate the account instead of deleting it.",
    );
  }
  // A student's own submissions are removed with them; a deleted class teacher is simply unassigned.
  const submissionsRemoved =
    user.role === "student" ? (await Submission.deleteMany({ studentId: id })).deletedCount : 0;
  await ClassModel.updateMany({ classTeacherId: id }, { $unset: { classTeacherId: "" } });
  await user.deleteOne();
  return ok({ deleted: true, submissionsRemoved });
});
