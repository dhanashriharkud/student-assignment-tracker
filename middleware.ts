import { NextResponse, type NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth-edge";

const ROLES = ["admin", "teacher", "student"] as const;

/**
 * First line of defence: redirects visitors without a valid token and users who open another
 * role's area. Every API handler and the dashboard layout re-check the session independently.
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const role = ROLES.find((r) => pathname === `/${r}` || pathname.startsWith(`/${r}/`));
  if (!role) return NextResponse.next();

  const token = req.cookies.get("token")?.value;
  const claims = token ? await verifyToken(token) : null;
  if (!claims) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (claims.role !== role) {
    const url = new URL(`/${claims.role}`, req.url);
    url.searchParams.set("denied", "1");
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/teacher/:path*", "/student/:path*"] };
