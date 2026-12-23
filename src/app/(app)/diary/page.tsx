import type { Metadata } from "next";
import { requireUser } from "@/lib/user";

export const metadata: Metadata = { title: "Diary" };

export default async function DiaryPage() {
  await requireUser();
  return (
    <>
      <h1 className="text-4xl">Diary</h1>
      <p className="mt-3">Your daily pages will be here.</p>
    </>
  );
}
