import type { Metadata } from "next";
import AssignmentList from "@/components/AssignmentList";

export const metadata: Metadata = { title: "Assignments" };

export default async function TeacherAssignmentsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <AssignmentList key={q ?? ""} role="teacher" initialQ={q} />;
}
