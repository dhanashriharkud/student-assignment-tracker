import { NextRequest } from "next/server";
import { ApiError, assertId, handle, notFound, ok, parseBody } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { classSchema } from "@/lib/validators";
import Assignment from "@/models/Assignment";
import ClassModel from "@/models/Class";
import User from "@/models/User";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  await requireAuth(["admin"]);
  assertId(id, "Class");
  const input = await parseBody(req, classSchema);
  await connectDB();
  const doc = await ClassModel.findById(id);
  if (!doc) notFound("Class");

  const teacherId = input.classTeacherId || undefined;
  if (teacherId && !(await User.exists({ _id: teacherId, role: "teacher" }))) {
    throw new ApiError(400, "VALIDATION", "Class teacher must be an existing teacher", {
      classTeacherId: ["Select a valid teacher"],
    });
  }
  const oldLabel = doc.label;
  doc.className = input.className;
  doc.section = input.section;
  doc.academicYear = input.academicYear;
  doc.set("classTeacherId", teacherId);
  await doc.save(); // pre-validate hook recomputes the label

  // Keep students and assignments pointing at the renamed class.
  if (oldLabel && oldLabel !== doc.label) {
    await Promise.all([
      User.updateMany({ className: oldLabel }, { className: doc.label }),
      Assignment.updateMany({ className: oldLabel }, { className: doc.label }),
    ]);
  }
  return ok(doc);
});

export const DELETE = handle(async (_req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  await requireAuth(["admin"]);
  assertId(id, "Class");
  await connectDB();
  const doc = await ClassModel.findById(id);
  if (!doc) notFound("Class");
  const [students, assignments] = await Promise.all([
    User.countDocuments({ className: doc.label }),
    Assignment.countDocuments({ className: doc.label }),
  ]);
  if (students || assignments) {
    throw new ApiError(
      409,
      "HAS_LINKED_RECORDS",
      `This class has ${students} student(s) and ${assignments} assignment(s). Move or remove them first.`,
    );
  }
  await doc.deleteOne();
  return ok({ deleted: true });
});
