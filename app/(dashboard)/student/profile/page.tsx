import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ProfileView from "@/components/ProfileView";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "My profile" };

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) redirect("/login");
  return <ProfileView userId={session.id} self />;
}
