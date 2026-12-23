import type { Metadata } from "next";
import Link from "next/link";
import { EntryView } from "@/components/entry-view";
import { Button } from "@/components/ui/button";
import { addMonths, formatDate, isDiaryDate, isMonth, monthGrid, today } from "@/lib/dates";
import { getEntry, getWrittenDates } from "@/lib/entries";
import { requireUser } from "@/lib/user";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Calendar" };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const FIRST_MONTH = "2000-01";

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  await requireUser();
  const query = await searchParams;
  const now = today();
  const thisMonth = now.slice(0, 7);

  // A chosen day decides the month. Anything invalid falls back to this month.
  const day = typeof query.day === "string" && isDiaryDate(query.day) ? query.day : null;
  const asked = typeof query.month === "string" && isMonth(query.month) ? query.month : thisMonth;
  const month = day ? day.slice(0, 7) : asked < FIRST_MONTH || asked > thisMonth ? thisMonth : asked;

  const [written, entry] = await Promise.all([getWrittenDates(month), day ? getEntry(day) : null]);
  const { days, blanks } = monthGrid(month);
  const link = "inline-flex min-h-11 items-center underline";

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[24rem_minmax(0,1fr)]">
      <section aria-labelledby="month" className="w-full max-w-96">
        <h1 id="month" className="text-4xl">{formatDate(`${month}-01`, { month: "long", year: "numeric" })}</h1>
        <div className="mb-2 flex gap-5">
          {month > FIRST_MONTH && (
            <Link className={link} href={`/calendar?month=${addMonths(month, -1)}`}>Previous month</Link>
          )}
          {month < thisMonth && (
            <Link className={link} href={`/calendar?month=${addMonths(month, 1)}`}>Next month</Link>
          )}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((name) => (
            <span key={name} aria-hidden className="text-center text-sm font-bold">{name}</span>
          ))}
          {days.map((date, index) => {
            const hasPage = written.has(date);
            const box = cn(
              "flex aspect-square flex-col items-center justify-center rounded-md border bg-card",
              hasPage && "border-[#c79a35] bg-sticky font-bold",
              date === now && "border-2 border-foreground",
              date === day && "outline-3 outline-foreground",
            );
            const style = index === 0 ? { gridColumnStart: blanks + 1 } : undefined;
            const number = Number(date.slice(8));
            if (date > now) {
              return (
                <span key={date} style={style} className={cn(box, "bg-transparent text-muted-foreground")}>
                  {number}
                </span>
              );
            }
            return (
              <Link
                key={date}
                href={`/calendar?day=${date}`}
                scroll={false}
                prefetch={false}
                style={style}
                aria-label={`${formatDate(date)}${hasPage ? ", has a page" : ""}`}
                aria-current={date === day ? "true" : undefined}
                className={cn(box, "hover:border-foreground")}
              >
                {number}
                {hasPage && <span aria-hidden className="size-1.5 rounded-full bg-destructive" />}
              </Link>
            );
          })}
        </div>
        <p className="mt-3 text-muted-foreground">A red dot means you wrote that day.</p>
      </section>

      <section aria-label="Chosen day" className="rounded-lg border bg-card p-5">
        {!day && <p>Pick a day to read its page.</p>}
        {day && (
          <div className="grid gap-5">
            {entry ? (
              <EntryView key={entry.id} entry={entry} compact />
            ) : (
              <div>
                <h2 className="text-3xl">{formatDate(day, { month: "long", day: "numeric" })}</h2>
                <p className="mt-1">No page for this day.</p>
              </div>
            )}
            <Button asChild variant="outline" className="justify-self-start">
              <Link href={`/diary/${day}`}>{entry ? "Open page" : "Write a page"}</Link>
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
