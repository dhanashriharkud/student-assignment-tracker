import type { Metadata } from "next";
import EditAssignment from "@/components/EditAssignment";

export const metadata: Metadata = { title: "Edit assignment" };

export default async function EditAssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditAssignment id={id} />;
}
