import type { Metadata } from "next";
import AssignmentDetail from "@/components/AssignmentDetail";

export const metadata: Metadata = { title: "Assignment details" };

export default async function TeacherAssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssignmentDetail id={id} role="teacher" />;
}
