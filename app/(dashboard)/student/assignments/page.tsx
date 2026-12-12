import type { Metadata } from "next";
import AssignmentList from "@/components/AssignmentList";

export const metadata: Metadata = { title: "My assignments" };

export default async function StudentAssignmentsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <AssignmentList key={q ?? ""} role="student" initialQ={q} />;
}
