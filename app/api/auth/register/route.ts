import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { handle, ok, parseBody, rateLimit, ApiError } from "@/lib/api";
import { setAuthCookie, signToken } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { registerSchema } from "@/lib/validators";
import ClassModel from "@/models/Class";
import User, { publicUser } from "@/models/User";

export const POST = handle(async (req: NextRequest) => {
  rateLimit(`register:${req.headers.get("x-forwarded-for") ?? "local"}`, 10, 60_000);
  const input = await parseBody(req, registerSchema);
  await connectDB();

  if (input.role === "student" && !(await ClassModel.exists({ label: input.className }))) {
    throw new ApiError(400, "VALIDATION", "Selected class does not exist", { className: ["Select a valid class"] });
  }
  if (await User.exists({ email: input.email })) {
    throw new ApiError(409, "DUPLICATE", "An account with this email already exists", {
      email: ["Email is already registered"],
    });
  }

  const needsApproval = input.role === "teacher" && process.env.REQUIRE_TEACHER_APPROVAL === "true";
  const user = await User.create({
    name: input.name,
    email: input.email,
    password: await bcrypt.hash(input.password, 12),
    role: input.role,
    className: input.role === "student" ? input.className : undefined,
    isActive: !needsApproval,
  });

  if (needsApproval) {
    return ok(
      { pendingApproval: true, message: "Account created. An administrator must activate it before you can sign in." },
      { status: 201 },
    );
  }
  await setAuthCookie(await signToken({ sub: String(user._id), role: user.role }));
  return ok({ user: publicUser(user.toObject()), pendingApproval: false }, { status: 201 });
});
