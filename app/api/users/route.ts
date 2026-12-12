import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { ApiError, escapeRegex, handle, ok, paging, parseBody } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { userCreateSchema } from "@/lib/validators";
import ClassModel from "@/models/Class";
import User, { publicUser } from "@/models/User";

export const GET = handle(async (req: NextRequest) => {
  await requireAuth(["admin"]);
  await connectDB();
  const sp = req.nextUrl.searchParams;
  const { page, limit, skip, sort } = paging(sp, ["createdAt", "name", "email", "className"]);

  const filter: Record<string, unknown> = {};
  const role = sp.get("role");
  if (role && ["admin", "teacher", "student"].includes(role)) filter.role = role;
  const className = sp.get("className");
  if (className) filter.className = className;
  const active = sp.get("isActive");
  if (active === "true" || active === "false") filter.isActive = active === "true";
  const q = sp.get("q")?.trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  return ok(items, { meta: { page, limit, total } });
});

export const POST = handle(async (req: NextRequest) => {
  await requireAuth(["admin"]);
  const input = await parseBody(req, userCreateSchema);
  await connectDB();

  if (input.role === "student" && !(await ClassModel.exists({ label: input.className }))) {
    throw new ApiError(400, "VALIDATION", "Selected class does not exist", { className: ["Select a valid class"] });
  }
  if (await User.exists({ email: input.email })) {
    throw new ApiError(409, "DUPLICATE", "A user with this email already exists", { email: ["Email already in use"] });
  }
  const user = await User.create({
    ...input,
    className: input.role === "student" ? input.className : undefined,
    password: await bcrypt.hash(input.password, 12),
  });
  return ok(publicUser(user.toObject()), { status: 201 });
});
