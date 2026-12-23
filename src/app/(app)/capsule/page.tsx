import type { Metadata } from "next";
import { requireUser } from "@/lib/user";

export const metadata: Metadata = { title: "Time capsules" };

export default async function CapsulePage() {
  await requireUser();
  return (
    <>
      <h1 className="text-4xl">Time capsules</h1>
      <p className="mt-3">Your sealed and opened capsules will be here.</p>
    </>
  );
}
