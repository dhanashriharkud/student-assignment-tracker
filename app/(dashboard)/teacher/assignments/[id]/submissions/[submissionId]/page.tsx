import type { Metadata } from "next";
import EvaluationPanel from "@/components/EvaluationPanel";

export const metadata: Metadata = { title: "Evaluate submission" };

export default async function EvaluationPage({ params }: { params: Promise<{ id: string; submissionId: string }> }) {
  const { id, submissionId } = await params;
  return <EvaluationPanel assignmentId={id} submissionId={submissionId} />;
}
