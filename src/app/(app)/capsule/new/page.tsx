import type { Metadata } from "next";
import { addDays, today } from "@/lib/dates";
import { getPageChoices } from "@/lib/entries";
import { requireUser } from "@/lib/user";
import { CapsuleForm } from "./capsule-form";

export const metadata: Metadata = { title: "Make a capsule" };

export default async function NewCapsulePage() {
  await requireUser();
  const pages = await getPageChoices();
  const now = today();
  // The database checks both limits again: tomorrow, up to 50 years from now.
  return <CapsuleForm pages={pages} firstDay={addDays(now, 1)} lastDay={addDays(now, 365 * 50)} />;
}
