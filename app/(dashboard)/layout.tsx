import { redirect } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import { getSession } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Middleware already checked the token; this re-checks the account (e.g. deactivated since login).
  const session = await getSession();
  if (!session) redirect("/login");
  return (
    <DashboardShell user={{ name: session.name, email: session.email, role: session.role }}>{children}</DashboardShell>
  );
}
