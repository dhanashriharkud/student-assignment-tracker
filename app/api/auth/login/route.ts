import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { ApiError, handle, ok, parseBody, rateLimit } from "@/lib/api";
import { setAuthCookie, signToken } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { loginSchema } from "@/lib/validators";
import User, { publicUser } from "@/models/User";

export const POST = handle(async (req: NextRequest) => {
  const { email, password } = await parseBody(req, loginSchema);
  rateLimit(`login:${req.headers.get("x-forwarded-for") ?? "local"}:${email}`, 5, 60_000);
  await connectDB();

  const user = await User.findOne({ email }).select("+password");
  // Same message for unknown email and wrong password so accounts cannot be enumerated.
  const valid = user ? await bcrypt.compare(password, user.password) : false;
  if (!user || !valid) throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  if (!user.isActive) {
    throw new ApiError(403, "ACCOUNT_INACTIVE", "This account is deactivated. Please contact an administrator.");
  }

  await setAuthCookie(await signToken({ sub: String(user._id), role: user.role }));
  return ok({ user: publicUser(user.toObject()) });
});
