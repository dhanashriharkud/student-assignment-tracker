import type { Metadata } from "next";
import ClassManager from "@/components/ClassManager";

export const metadata: Metadata = { title: "Classes" };

export default function ClassesPage() {
  return <ClassManager />;
}
