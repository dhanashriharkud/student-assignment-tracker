import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import LoginForm from "@/components/LoginForm";
import { getSession, homeFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await getSession();
  if (session) redirect(homeFor(session.role));
  const { next } = await searchParams;
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue to your dashboard.">
      <LoginForm next={next?.startsWith("/") && !next.startsWith("//") ? next : undefined} />
    </AuthShell>
  );
}
