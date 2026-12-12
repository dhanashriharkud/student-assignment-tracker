import type { Metadata } from "next";
import TeacherTable from "@/components/TeacherTable";

export const metadata: Metadata = { title: "Teachers" };

export default async function TeachersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <TeacherTable key={q ?? ""} initialQ={q} />;
}
