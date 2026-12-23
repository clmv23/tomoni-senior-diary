import type { Metadata } from "next";
import { requireUser } from "@/lib/user";

export const metadata: Metadata = { title: "Graduation" };

export default async function GraduationPage() {
  await requireUser();
  return (
    <>
      <h1 className="text-4xl">Graduation</h1>
      <p className="mt-3">This page is being made by another member of the team.</p>
    </>
  );
}
