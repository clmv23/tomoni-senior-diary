import type { Metadata } from "next";
import { requireUser } from "@/lib/user";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage() {
  await requireUser();
  return (
    <>
      <h1 className="text-4xl">Calendar</h1>
      <p className="mt-3">The days you wrote will be marked here.</p>
    </>
  );
}
