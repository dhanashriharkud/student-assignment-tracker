// Edge-safe token verification (no database or next/headers imports) used by middleware.ts.
import { jwtVerify } from "jose";

export type EdgeRole = "admin" | "teacher" | "student";

export async function verifyToken(token: string): Promise<{ sub: string; role: EdgeRole } | null> {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(s));
    if (!payload.sub) return null;
    return { sub: payload.sub, role: payload.role as EdgeRole };
  } catch {
    return null;
  }
}
