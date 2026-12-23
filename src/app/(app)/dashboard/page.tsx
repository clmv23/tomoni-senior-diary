import type { Metadata } from "next";
import Link from "next/link";
import { Countdown } from "@/components/countdown";
import { Envelope } from "@/components/envelope";
import { HangingPage } from "@/components/hanging-page";
import { MoodStamp } from "@/components/mood-stamp";
import { Button } from "@/components/ui/button";
import { getNextCapsule, type Capsule } from "@/lib/capsules";
import { addDays, formatDate, formatMoment, today } from "@/lib/dates";
import { getRecentEntries, type RecentEntry } from "@/lib/entries";
import { promptFor } from "@/lib/prompts";
import { requireUser } from "@/lib/user";

export const metadata: Metadata = { title: "Home" };

const WEEK = 7;

/** Where each page hangs: the string is lower in the middle. */
const SLOTS = [
  { drop: 20, tilt: -2.5 },
  { drop: 32, tilt: 1.5 },
  { drop: 32, tilt: -1.5 },
  { drop: 20, tilt: 2.5 },
];

export default async function DashboardPage() {
  const user = await requireUser();
  // There is one page per day, so the newest 7 always cover the last 7 days.
  const [entries, capsule] = await Promise.all([getRecentEntries(WEEK), getNextCapsule()]);
  const date = today();
  const wroteToday = entries.some((entry) => entry.entry_date === date);

  return (
    <div className="grid gap-x-10 gap-y-9 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-8">
        <div className="flex items-start gap-5">
          <TearOffDate date={date} />
          <h1 className="self-center text-4xl [overflow-wrap:anywhere]">
            Kumusta ang araw mo{user.displayName && `, ${user.displayName}`}?
          </h1>
        </div>

        <section
          aria-label="Daily prompt"
          className="relative -rotate-1 bg-sticky px-6 pt-8 pb-6 shadow-[0_6px_14px_#6b502b38]"
        >
          <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-2 bg-tab-diary/80" />
          <h2 className="mb-5 text-3xl">{promptFor(date)}</h2>
          <Button asChild>
            <Link href="/diary">{wroteToday ? "Read today's page" : "Write today's page"}</Link>
          </Button>
        </section>
      </div>

      <CapsuleCorner capsule={capsule} />
      <RecentPages entries={entries.slice(0, SLOTS.length)} />
      <Week entries={entries} date={date} />
    </div>
  );
}

/** The daily calendar on the wall where you tear off yesterday. */
function TearOffDate({ date }: { date: string }) {
  const part = (options: Intl.DateTimeFormatOptions) => formatDate(date, options);
  return (
    <time dateTime={date} className="block w-24 flex-none -rotate-3 bg-card text-center shadow-[0_3px_0_#fff,0_4px_0_#cdbb9c,0_8px_12px_#6b502b33]">
      <span className="sr-only">{formatDate(date)}</span>
      <span aria-hidden>
        <span className="block bg-destructive py-0.5 text-sm font-bold text-white">{part({ month: "long" })}</span>
        <span className="block pt-1.5 font-heading text-5xl leading-none font-bold">{part({ day: "numeric" })}</span>
        <span className="block pb-2 text-sm">{part({ weekday: "long" })}</span>
      </span>
    </time>
  );
}

function CapsuleCorner({ capsule }: { capsule: Capsule | null }) {
  return (
    <section aria-label="Time capsule" className="order-1 grid content-start justify-items-center gap-4 text-center lg:order-none">
      <Link href={capsule ? `/capsule/${capsule.id}` : "/capsule/new"} aria-hidden tabIndex={-1} className="relative w-64 max-w-full rotate-3 transition-transform hover:rotate-0">
        <Envelope open={!capsule} className="w-full drop-shadow-[0_6px_8px_#6b502b45]" />
        {capsule && <Postmark openAt={capsule.open_at} />}
      </Link>
      {capsule ? (
        <>
          <h2 className="mt-2 text-3xl [overflow-wrap:anywhere]">{capsule.title}</h2>
          <Countdown openAt={capsule.open_at} now={serverNow()} />
          <p className="text-muted-foreground">Opens {formatMoment(capsule.open_at)}</p>
        </>
      ) : (
        <>
          <h2 className="text-3xl">No sealed capsule yet</h2>
          <p>Write a letter to your future self and lock it until a day you choose.</p>
        </>
      )}
      <Button asChild variant="outline">
        <Link href={capsule ? "/capsule" : "/capsule/new"}>{capsule ? "View capsules" : "Make a capsule"}</Link>
      </Button>
    </section>
  );
}

/** Stamped with the day the letter arrives. The same date is written below the envelope. */
function Postmark({ openAt }: { openAt: string }) {
  const [day, year] = formatMoment(openAt).split(", ");
  const [month, number] = day.split(" ");
  return (
    <svg viewBox="0 0 120 60" className="absolute right-2 bottom-2 w-28 -rotate-6 opacity-75" fill="none" stroke="#3f4f78" strokeWidth="1.8">
      <path d="M58 18q8-6 15 0t15 0 15 0 15 0M60 30q8-6 15 0t15 0 15 0 12 0M58 42q8-6 15 0t15 0 15 0 15 0" />
      <circle cx="30" cy="30" r="27" />
      <circle cx="30" cy="30" r="22.5" strokeWidth="1" />
      <g fill="#3f4f78" stroke="none" textAnchor="middle" className="font-bold">
        <text x="30" y="22" fontSize="9">{month.slice(0, 3).toUpperCase()}</text>
        <text x="30" y="37" fontSize="16">{number}</text>
        <text x="30" y="46" fontSize="8">{year}</text>
      </g>
    </svg>
  );
}

function RecentPages({ entries }: { entries: RecentEntry[] }) {
  return (
    <section aria-labelledby="recent" className="min-w-0 lg:col-span-2">
      <div className="flex items-center justify-between gap-4">
        <h2 id="recent" className="text-3xl">Recent pages</h2>
        {entries.length > 0 && (
          <Link href="/calendar" className="inline-flex min-h-11 items-center underline">See calendar</Link>
        )}
      </div>
      {/* Bleeds to the edges of the page. On phones the string can be swiped. */}
      <div className="-mx-4.5 overflow-x-auto md:-mx-10">
        <div className="relative min-w-[39rem] pb-6">
          <svg aria-hidden viewBox="0 0 100 48" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-12 w-full">
            <path d="M0 10Q50 58 100 10" fill="none" stroke="#a98f66" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          <ul className="relative grid grid-cols-4 gap-6 px-6 md:px-12">
            {entries.map((entry, index) => (
              <li key={entry.id} className="min-w-0" style={{ paddingTop: SLOTS[index].drop }}>
                <Clothespin />
                <HangingPage entry={entry} tilt={SLOTS[index].tilt} />
              </li>
            ))}
            {entries.length === 0 && (
              <li className="col-span-2 max-w-72 pt-6">
                <Clothespin />
                <p className="-rotate-1 bg-card p-5 shadow-[0_4px_10px_#4b371f40]">
                  Your pages will show up here after you write one.
                </p>
              </li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Clothespin() {
  return (
    <span aria-hidden className="relative z-1 mx-auto -mb-4 block h-8 w-3 rounded-sm bg-[#d9b078] shadow-[inset_-3px_0_0_#c2955a,0_1px_2px_#4b371f66]">
      <span className="absolute inset-x-0 top-3 h-0.5 bg-[#8a8f98]" />
    </span>
  );
}

function Week({ entries, date }: { entries: RecentEntry[]; date: string }) {
  const days = Array.from({ length: WEEK }, (_, index) => addDays(date, index - WEEK + 1));
  return (
    <section aria-labelledby="week" className="min-w-0 lg:col-span-2">
      <h2 id="week" className="text-3xl">Your last 7 days</h2>
      <ol className="mt-3 grid grid-cols-7 gap-1">
        {days.map((day, index) => {
          const mood = entries.find((entry) => entry.entry_date === day)?.mood ?? null;
          return (
            <li key={day} className="min-w-0">
              <Link
                href={`/diary/${day}`}
                aria-label={`${formatDate(day)}, ${mood ? `feeling ${mood}` : "no page yet"}`}
                className="group grid grid-cols-1 justify-items-center rounded-lg py-2 hover:bg-muted"
              >
                <MoodStamp mood={mood} className={`w-full max-w-16 transition-transform group-hover:scale-110 ${index % 2 ? "rotate-6" : "-rotate-6"}`} />
                <span className="font-bold max-sm:text-sm">{day === date ? "Today" : formatDate(day, { weekday: "short" })}</span>
                <span className="text-sm text-muted-foreground first-letter:uppercase max-sm:hidden">{mood ?? "Add a page"}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const serverNow = () => Date.now();
