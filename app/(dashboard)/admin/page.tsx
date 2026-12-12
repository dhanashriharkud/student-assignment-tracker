import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminDashboard from "@/components/dashboards/AdminDashboard";
import { PageHeader } from "@/components/ui";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin dashboard" };

export default async function AdminPage() {
  const s = await getSession();
  if (!s) redirect("/login");
  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Overview of users, classes and learning activity." />
      <AdminDashboard name={s.name} />
    </>
  );
}
