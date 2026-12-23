import { redirect } from "next/navigation";
import { isDate, today } from "@/lib/dates";
import { requireUser } from "@/lib/user";

/** Opens today's page, or the day chosen in the date form. */
export default async function DiaryPage({ searchParams }: PageProps<"/diary">) {
  await requireUser();
  const { date } = await searchParams;
  redirect(`/diary/${typeof date === "string" && isDate(date) ? date : today()}`);
}
