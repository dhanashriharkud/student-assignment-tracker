import type { Metadata } from "next";
import AssignmentForm from "@/components/AssignmentForm";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "New assignment" };

export default function NewAssignmentPage() {
  return (
    <>
      <PageHeader title="Create assignment" subtitle="Set the class, subject, deadline and total marks." />
      <AssignmentForm />
    </>
  );
}
