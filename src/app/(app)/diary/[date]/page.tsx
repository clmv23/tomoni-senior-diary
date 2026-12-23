import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryView } from "@/components/entry-view";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays, formatDate, isDate, isDiaryDate, today } from "@/lib/dates";
import { getEntry } from "@/lib/entries";
import { requireUser } from "@/lib/user";
import { DeleteEntry } from "./delete-entry";
import { EntryEditor } from "./entry-editor";

export const metadata: Metadata = { title: "Diary" };

export default async function DiaryDatePage({ params, searchParams }: PageProps<"/diary/[date]">) {
  const user = await requireUser();
  const { date } = await params;
  const { edit } = await searchParams;
  if (!isDate(date)) notFound();

  if (!isDiaryDate(date)) {
    return (
      <>
        <DateBar date={date} />
        <h1 className="text-4xl">This day isn&apos;t here yet</h1>
        <p className="mt-3">
          You can write pages up to today. <Link href="/diary" className="underline">Open today&apos;s page</Link>
        </p>
      </>
    );
  }

  const entry = await getEntry(date);
  if (!entry || edit) {
    return (
      <>
        <DateBar date={date} />
        <h1 className="sr-only">{entry ? "Edit page" : "New page"}</h1>
        <EntryEditor key={`${date}-${entry?.id}`} userId={user.id} date={date} entry={entry} />
      </>
    );
  }

  return (
    <>
      <DateBar date={date} />
      <div className="grid gap-6">
        <EntryView entry={entry} />
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href={`/diary/${date}?edit=1`}>Edit page</Link>
          </Button>
          <DeleteEntry userId={user.id} entryId={entry.id} />
        </div>
      </div>
    </>
  );
}

function DateBar({ date }: { date: string }) {
  const now = today();
  const link = "inline-flex min-h-11 items-center underline";
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <div>
        <p className="font-bold">{formatDate(date)}</p>
        <div className="flex gap-5">
          <Link className={link} href={`/diary/${addDays(date, -1)}`}>Previous day</Link>
          {date < now && <Link className={link} href={`/diary/${addDays(date, 1)}`}>Next day</Link>}
        </div>
      </div>
      {/* A plain form reloads the page, so unsaved writing gets a warning. */}
      <form action="/diary" className="flex gap-2">
        <Input
          type="date"
          name="date"
          aria-label="Go to a day"
          required
          min="2000-01-01"
          max={now}
          defaultValue={date}
          key={date}
          className="w-auto"
        />
        <Button variant="outline">Go</Button>
      </form>
    </div>
  );
}
