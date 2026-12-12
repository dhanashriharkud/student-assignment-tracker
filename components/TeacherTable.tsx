"use client";

import UserTable from "./UserTable";

export default function TeacherTable({ initialQ }: { initialQ?: string }) {
  return <UserTable role="teacher" initialQ={initialQ} />;
}
