import { NextRequest } from "next/server";
import { ApiError, handle, ok, parseBody } from "@/lib/api";
import { getSession, requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { classSchema } from "@/lib/validators";
import ClassModel from "@/models/Class";
import User from "@/models/User";

/** Public (names only) so the registration form can list classes; signed-in users get full details. */
export const GET = handle(async () => {
  await connectDB();
  const session = await getSession();
  const sort = { className: 1, section: 1 } as const;
  if (!session) {
    const items = await ClassModel.find().sort(sort).select("className section label academicYear").lean();
    return ok(items);
  }
  const [items, counts] = await Promise.all([
    ClassModel.find().sort(sort).populate("classTeacherId", "name").lean(),
    User.aggregate([{ $match: { role: "student" } }, { $group: { _id: "$className", n: { $sum: 1 } } }]),
  ]);
  const map = new Map<string, number>(counts.map((c) => [c._id as string, c.n as number]));
  return ok(items.map((c) => ({ ...c, studentCount: map.get(c.label ?? "") ?? 0 })));
});

export const POST = handle(async (req: NextRequest) => {
  await requireAuth(["admin"]);
  const input = await parseBody(req, classSchema);
  await connectDB();
  const teacherId = input.classTeacherId || undefined;
  if (teacherId && !(await User.exists({ _id: teacherId, role: "teacher" }))) {
    throw new ApiError(400, "VALIDATION", "Class teacher must be an existing teacher", {
      classTeacherId: ["Select a valid teacher"],
    });
  }
  const created = await ClassModel.create({ ...input, classTeacherId: teacherId });
  return ok(created, { status: 201 });
});
