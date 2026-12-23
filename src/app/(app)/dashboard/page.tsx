import type { Metadata } from "next";
import { requireUser } from "@/lib/user";

export const metadata: Metadata = { title: "Home" };

export default async function DashboardPage() {
  const user = await requireUser();
  return (
    <>
      <h1 className="text-4xl [overflow-wrap:anywhere]">Kumusta ang araw mo, {user.displayName}?</h1>
      <p className="mt-3">Your daily prompt, recent pages and capsule countdown will be here.</p>
    </>
  );
}
