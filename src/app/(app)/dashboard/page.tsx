import type { Metadata } from "next";
import Link from "next/link";
import { Countdown } from "@/components/countdown";
import { Envelope } from "@/components/envelope";
import { Thumbnail } from "@/components/thumbnail";
import { Button } from "@/components/ui/button";
import { getNextCapsule } from "@/lib/capsules";
import { formatDate, today } from "@/lib/dates";
import { getRecentEntries } from "@/lib/entries";
import { promptFor } from "@/lib/prompts";
import { requireUser } from "@/lib/user";

export const metadata: Metadata = { title: "Home" };

export default async function DashboardPage() {
  const user = await requireUser();
  const [entries, capsule] = await Promise.all([getRecentEntries(3), getNextCapsule()]);
  const date = today();
  const wroteToday = entries.some((entry) => entry.entry_date === date);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="grid gap-8">
        <div>
          <p className="text-muted-foreground">{formatDate(date)}</p>
          <h1 className="text-4xl [overflow-wrap:anywhere]">
            Kumusta ang araw mo{user.displayName && `, ${user.displayName}`}?
          </h1>
        </div>

        <section aria-label="Daily prompt" className="relative bg-sticky p-6 shadow-[0_3px_8px_#6b502b2e]">
          <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 -rotate-2 bg-tab-diary/80" />
          <h2 className="mb-4 text-3xl">{promptFor(date)}</h2>
          <Button asChild>
            <Link href="/diary">{wroteToday ? "Read today's page" : "Write today's page"}</Link>
          </Button>
        </section>

        <section>
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-3xl">Recent pages</h2>
            {entries.length > 0 && (
              <Link href="/calendar" className="inline-flex min-h-11 items-center underline">See calendar</Link>
            )}
          </div>
          {entries.length === 0 && <p className="mt-2">Your pages will show up here after you write one.</p>}
          <ul>
            {entries.map((entry) => (
              <li key={entry.id} className="border-b">
                <Link href={`/diary/${entry.entry_date}`} className="flex min-h-20 items-center gap-4 px-1 py-3 hover:bg-muted">
                  {entry.hasPhoto && <Thumbnail url={entry.photoUrl} />}
                  <span className="min-w-0">
                    <span className="block font-bold [overflow-wrap:anywhere]">{entry.title}</span>
                    <span className="text-muted-foreground">
                      {formatDate(entry.entry_date, { dateStyle: "long" })}, <span className="capitalize">{entry.mood}</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-label="Time capsule" className="grid justify-items-center gap-4 rounded-lg border bg-card p-6 text-center">
        <Envelope className="w-44" />
        {capsule ? (
          <>
            <h2 className="text-2xl [overflow-wrap:anywhere]">{capsule.title}</h2>
            <Countdown openAt={capsule.open_at} now={serverNow()} />
            <p className="text-muted-foreground">
              Opens {new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "Asia/Manila" }).format(new Date(capsule.open_at))}
            </p>
          </>
        ) : (
          <>
            <h2 className="text-2xl">No sealed capsule yet</h2>
            <p>Write a letter to your future self and lock it until a day you choose.</p>
          </>
        )}
        <Button asChild variant="outline">
          <Link href="/capsule">{capsule ? "View capsules" : "Go to capsules"}</Link>
        </Button>
      </section>
    </div>
  );
}

const serverNow = () => Date.now();
