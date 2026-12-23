"use client";

import { useState } from "react";
import Link from "next/link";
import { MOOD_INK } from "@/components/mood-stamp";
import { formatDate } from "@/lib/dates";
import type { RecentEntry } from "@/lib/entries";

/** A diary page hung on the Home string: a polaroid if it has a picture, a paper note if not. */
export function HangingPage({ entry, tilt }: { entry: RecentEntry; tilt: number }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photo = entry.photoUrl !== failedUrl ? entry.photoUrl : null;
  const title = (
    <span className="line-clamp-2 font-heading text-xl leading-tight font-bold [overflow-wrap:anywhere]">
      {entry.title}
    </span>
  );
  const date = (
    <span className="block text-sm text-muted-foreground">
      {formatDate(entry.entry_date, { month: "short", day: "numeric" })}, <span className="capitalize">{entry.mood}</span>
    </span>
  );

  return (
    <Link
      href={`/diary/${entry.entry_date}`}
      style={
        {
          "--tilt": `${tilt}deg`,
          ...(photo ? {} : { background: `color-mix(in srgb, ${MOOD_INK[entry.mood]} 20%, #fffdf7)` }),
        } as React.CSSProperties
      }
      className="hanging flex min-h-52 w-full flex-col gap-2 bg-white p-2.5 shadow-[0_4px_10px_#4b371f40]"
    >
      {photo ? (
        <>
          {/* Private links expire in minutes, so next/image must not cache them. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" onError={() => setFailedUrl(photo)} className="aspect-square w-full object-cover" />
          <span>{title}{date}</span>
        </>
      ) : (
        <>
          <span className="pt-2">{title}</span>
          <span className="line-clamp-4 text-sm [overflow-wrap:anywhere]">{entry.excerpt}</span>
          <span className="mt-auto">{date}</span>
        </>
      )}
    </Link>
  );
}
