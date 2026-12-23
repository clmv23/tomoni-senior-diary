"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUnsavedWarning } from "@/components/use-unsaved-warning";
import { formatDate, isDate } from "@/lib/dates";
import { LIMITS } from "@/lib/diary";
import type { PageChoice } from "@/lib/entries";
import { sealCapsule } from "@/lib/seal-capsule";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { PagePicker } from "./page-picker";

const STEPS = ["Letter", "Pages", "Date", "Review"] as const;

export function CapsuleForm({
  pages,
  firstDay,
  lastDay,
}: {
  pages: PageChoice[];
  firstDay: string;
  lastDay: string;
}) {
  // One id for all tries, so retrying after a lost connection never makes a second capsule.
  const [id] = useState(() => crypto.randomUUID());
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [letter, setLetter] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [openOn, setOpenOn] = useState("");

  const [error, setError] = useState<string>();
  const [progress, setProgress] = useState<string>();
  const [unknown, setUnknown] = useState(false);
  const [sealed, setSealed] = useState(false);
  const sealing = progress !== undefined;
  useUnsavedWarning(!sealed && Boolean(title || letter || picked.length || openOn));

  // Moves the screen reader and keyboard to the new step.
  const heading = useRef<HTMLHeadingElement>(null);
  const place = sealed ? "sealed" : step;
  const lastPlace = useRef(place);
  useEffect(() => {
    if (lastPlace.current === place) return;
    lastPlace.current = place;
    heading.current?.focus();
    window.scrollTo({ top: 0 });
  }, [place]);

  function problem() {
    if (step === 0 && !title.trim()) return "Add a title for your capsule.";
    if (step === 0 && !letter.trim()) return "Write a letter to your future self.";
    if (step === 2 && (!isDate(openOn) || openOn < firstDay)) return "Pick a date from tomorrow onward.";
    if (step === 2 && openOn > lastDay) return "Pick a date within 50 years.";
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sealing) return;
    const message = problem();
    setError(message);
    if (message) return;
    if (step < STEPS.length - 1) return setStep(step + 1);

    setProgress("Sealing…");
    const draft = { id, title: title.trim(), letter, openOn, entryIds: picked };
    const result = await sealCapsule(createClient(), draft, unknown, (done, total) => {
      if (total > 0) setProgress(done < total ? `Copying files, ${done} of ${total}…` : "Sealing…");
    });
    setProgress(undefined);
    if (result.status === "sealed") return setSealed(true);
    setUnknown(result.status === "unknown");
    setError(result.message);
  }

  if (sealed) {
    return (
      <div className="grid justify-items-center gap-4 text-center">
        <div aria-hidden className="sealing mb-4">
          <span className="sealing-back" />
          <span className="sealing-letter" />
          <span className="sealing-front" />
          <span className="sealing-flap" />
          <span className="sealing-wax">T</span>
        </div>
        <h1 ref={heading} tabIndex={-1} className="text-4xl outline-none">Sealed</h1>
        <p>See you on {formatDate(openOn, { dateStyle: "long" })}.</p>
        <Button asChild>
          <Link href={`/capsule/${id}`}>View capsule</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-2xl gap-6">
      <h1 className="text-4xl">Make a capsule</h1>
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((name, index) => (
          <li
            key={name}
            aria-current={index === step ? "step" : undefined}
            className={cn("border-t-4 pt-1.5", index <= step ? "border-tab-capsule font-bold" : "text-muted-foreground")}
          >
            {name}
          </li>
        ))}
      </ol>
      <h2 ref={heading} tabIndex={-1} className="sr-only">
        Step {step + 1} of {STEPS.length}: {STEPS[step]}
      </h2>

      {step === 0 && (
        <>
          <div>
            <label htmlFor="title" className="mb-1.5 block font-bold">Capsule title</label>
            <Input
              id="title"
              value={title}
              maxLength={LIMITS.title}
              placeholder="To me, after graduation"
              aria-describedby="title-note"
              onChange={(event) => setTitle(event.target.value)}
            />
            <p id="title-note" className="mt-1.5 text-muted-foreground">
              You will still see the title while it is sealed.
            </p>
          </div>
          <div>
            <label htmlFor="letter" className="mb-1.5 block font-bold">Letter to my future self</label>
            <textarea
              id="letter"
              value={letter}
              maxLength={LIMITS.letter}
              placeholder="Dear future me,"
              onChange={(event) => setLetter(event.target.value)}
              className="lined-paper block min-h-80 w-full resize-y placeholder:text-muted-foreground"
            />
            <p className={cn("mt-2 text-muted-foreground", letter.length >= LIMITS.letter && "font-bold text-destructive")}>
              {letter.length.toLocaleString("en-US")} of {LIMITS.letter.toLocaleString("en-US")} characters
            </p>
          </div>
        </>
      )}

      {step === 1 && <PagePicker pages={pages} picked={picked} onChange={setPicked} />}

      {step === 2 && (
        <div>
          <label htmlFor="open-on" className="mb-1.5 block font-bold">Open date</label>
          <Input
            id="open-on"
            type="date"
            min={firstDay}
            max={lastDay}
            value={openOn}
            aria-describedby="open-note"
            onChange={(event) => setOpenOn(event.target.value)}
            className="w-auto"
          />
          <p id="open-note" className="mt-3">
            It opens at 12:00 AM, Philippine time. You can&apos;t change this date after sealing.
          </p>
        </div>
      )}

      {step === 3 && (
        <>
          <div className="grid gap-4 rounded-lg border bg-card p-6">
            <h3 className="text-3xl [overflow-wrap:anywhere]">{title.trim()}</h3>
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{letter}</p>
            <div>
              <p className="font-bold">
                {picked.length === 0 && "No diary pages, just the letter"}
                {picked.length > 0 && `${picked.length} diary ${picked.length === 1 ? "page" : "pages"}:`}
              </p>
              <ul className="ml-5 list-disc">
                {pages.filter((page) => picked.includes(page.id)).map((page) => (
                  <li key={page.id} className="[overflow-wrap:anywhere]">
                    {page.title} ({formatDate(page.entry_date, { dateStyle: "medium" })})
                  </li>
                ))}
              </ul>
            </div>
            <p className="font-bold">Opens {formatDate(openOn, { dateStyle: "long" })}</p>
          </div>
          <p>
            Once sealed, you can&apos;t read, edit or reschedule this capsule until it opens. You can only delete it.
          </p>
        </>
      )}

      <p role="alert" className="font-bold text-destructive empty:hidden">{error}</p>
      <div className="flex flex-wrap justify-between gap-3">
        {step === 0 ? (
          <Button asChild variant="outline">
            <Link href="/capsule">Cancel</Link>
          </Button>
        ) : (
          // Editing is off while we don't know if this version was already sealed.
          <Button
            variant="outline"
            type="button"
            disabled={sealing || unknown}
            onClick={() => {
              setError(undefined);
              setStep(step - 1);
            }}
          >
            Back
          </Button>
        )}
        <Button type="submit" disabled={sealing}>
          {progress ?? (unknown ? "Check again" : step === STEPS.length - 1 ? "Seal capsule" : "Next")}
        </Button>
      </div>
    </form>
  );
}
