import { handle, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { adminStats, studentStats, teacherStats } from "@/services/stats";

/** Role-aware dashboard numbers: each role only ever receives its own data. */
export const GET = handle(async () => {
  const s = await requireAuth();
  await connectDB();
  if (s.role === "admin") return ok(await adminStats());
  if (s.role === "teacher") return ok(await teacherStats(s.id));
  return ok(await studentStats(s.id, s.className ?? ""));
});
