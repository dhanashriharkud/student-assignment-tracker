import type { Metadata } from "next";
import { redirect } from "next/navigation";
import StudentDashboard from "@/components/dashboards/StudentDashboard";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Student dashboard" };

export default async function StudentPage() {
  const s = await getSession();
  if (!s) redirect("/login");
  return <StudentDashboard user={{ name: s.name, email: s.email, className: s.className }} />;
}
