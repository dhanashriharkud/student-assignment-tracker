import type { Metadata } from "next";
import { redirect } from "next/navigation";
import TeacherDashboard from "@/components/dashboards/TeacherDashboard";
import { PageHeader } from "@/components/ui";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Teacher dashboard" };

export default async function TeacherPage() {
  const s = await getSession();
  if (!s) redirect("/login");
  return (
    <>
      <PageHeader title="Teacher dashboard" subtitle="Your assignments, submissions and deadlines at a glance." />
      <TeacherDashboard name={s.name} />
    </>
  );
}
