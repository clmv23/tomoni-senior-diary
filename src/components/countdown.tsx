"use client";

import { useEffect, useState } from "react";

/**
 * Display only. The database decides when a capsule opens.
 * `now` is the server's time, so a wrong clock on the phone doesn't change the count.
 */
export function Countdown({
  openAt,
  now,
  whenReady,
}: {
  openAt: string;
  now: number;
  whenReady?: React.ReactNode;
}) {
  const [current, setCurrent] = useState(now);

  useEffect(() => {
    const started = performance.now();
    const timer = setInterval(() => setCurrent(now + performance.now() - started), 1000);
    return () => clearInterval(timer);
  }, [now]);

  // Rounded up, so it never says ready before the capsule can really open.
  const left = Math.max(0, Math.ceil((Date.parse(openAt) - current) / 1000));
  if (left === 0) return whenReady ?? <p className="font-heading text-2xl font-bold">Ready to open</p>;

  const parts = [
    [Math.floor(left / 86_400), "days"],
    [Math.floor(left / 3600) % 24, "hours"],
    [Math.floor(left / 60) % 60, "mins"],
    [left % 60, "secs"],
  ] as const;

  return (
    <dl role="timer" className="flex justify-center gap-4 tabular-nums">
      {parts.map(([value, unit]) => (
        <div key={unit} className="flex flex-col-reverse">
          <dt>{unit}</dt>
          <dd className="font-heading text-4xl leading-none font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
