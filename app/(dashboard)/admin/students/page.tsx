import type { Metadata } from "next";
import StudentTable from "@/components/StudentTable";

export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <StudentTable key={q ?? ""} initialQ={q} />;
}
