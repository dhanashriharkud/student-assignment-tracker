"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AssignmentForm from "./AssignmentForm";
import { Button, Card, EmptyState, PageHeader, Skeleton } from "./ui";
import { useFetch } from "@/hooks/useApi";
import type { AssignmentDTO } from "@/types";

export default function EditAssignment({ id }: { id: string }) {
  const { data, loading, error, reload } = useFetch<AssignmentDTO>(`/api/assignments/${id}`);
  return (
    <>
      <Link href={`/teacher/assignments/${id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to assignment
      </Link>
      <PageHeader title="Edit assignment" subtitle="Update the details. Students see changes immediately." />
      {loading && !data ? (
        <Skeleton className="mx-auto h-96 max-w-3xl rounded-2xl" />
      ) : error || !data ? (
        <Card>
          <EmptyState title="Could not load the assignment" text={error} action={<Button onClick={reload}>Retry</Button>} />
        </Card>
      ) : (
        <AssignmentForm assignment={data} />
      )}
    </>
  );
}
