"use client";

import UserTable from "./UserTable";

export default function StudentTable({ initialQ }: { initialQ?: string }) {
  return <UserTable role="student" initialQ={initialQ} />;
}
