import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { connectDB } from "./mongodb";
import { ApiError } from "./api";
import User from "@/models/User";

export type Role = "admin" | "teacher" | "student";

export interface Session {
  id: string;
  role: Role;
  name: string;
  email: string;
  className?: string;
}

export const COOKIE_NAME = "token";
const MAX_AGE = 60 * 60 * 24 * 7;

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new ApiError(503, "SERVER_MISCONFIGURED", "The server is not configured: JWT_SECRET is missing or shorter than 32 characters. Run `npm run setup` and restart.");
  return new TextEncoder().encode(s);
}

export async function signToken(payload: { sub: string; role: Role }) {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    return { sub: payload.sub, role: payload.role as Role };
  } catch {
    return null;
  }
}

export async function setAuthCookie(token: string) {
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearAuthCookie() {
  (await cookies()).set(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
}

/** Reads the cookie, verifies the JWT and re-checks the account in the database. */
export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const claims = await verifyToken(token);
  if (!claims) return null;
  await connectDB();
  const user = await User.findById(claims.sub).lean();
  if (!user || !user.isActive) return null;
  return {
    id: String(user._id),
    role: user.role,
    name: user.name,
    email: user.email,
    className: user.className ?? undefined,
  };
}

export async function requireAuth(roles?: Role[]): Promise<Session> {
  const session = await getSession();
  if (!session) throw new ApiError(401, "UNAUTHORIZED", "Please sign in to continue");
  if (roles && !roles.includes(session.role)) {
    throw new ApiError(403, "FORBIDDEN", "You do not have access to this resource");
  }
  return session;
}

export const homeFor = (role: Role) => `/${role}`;
