"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Polaroid } from "@/components/polaroid";
import { Button } from "@/components/ui/button";
import { Recorder, type Take } from "@/components/recorder";
import { useUnsavedWarning } from "@/components/use-unsaved-warning";
import {
  LIMITS,
  MOODS,
  VLOG_TEMPLATE,
  type Entry,
  type Mood,
  type Photo,
  type RecordingKind,
} from "@/lib/diary";
import { removeMedia, uploadMedia } from "@/lib/diary-media";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type NewPhoto = { key: string; blob: Blob; preview: string };

const OFFLINE = "Your page wasn't saved. Check your connection and try again.";

export function EntryEditor({ userId, date, entry }: { userId: string; date: string; entry: Entry | null }) {
  const router = useRouter();
  const [navigating, startNavigation] = useTransition();
  const [saving, setSaving] = useState(false);
  const [readingPhotos, setReadingPhotos] = useState(false);
  const [error, setError] = useState<string>();
  const [unsaved, setUnsaved] = useState(false);
  useUnsavedWarning(unsaved);

  // One id for all tries, so retrying after a lost connection never makes a second page.
  const [entryId] = useState(() => entry?.id ?? crypto.randomUUID());
  const [exists, setExists] = useState(Boolean(entry));
  const [title, setTitle] = useState(entry?.title ?? "");
  const [body, setBody] = useState(entry?.body ?? VLOG_TEMPLATE);
  const [mood, setMood] = useState<Mood | null>(entry?.mood ?? null);
  const [kept, setKept] = useState<Photo[]>(entry?.photos ?? []);
  const [removed, setRemoved] = useState<number[]>([]);
  const [added, setAdded] = useState<NewPhoto[]>([]);

  // Changes waiting to be saved: a new take, null to remove, undefined for no change.
  const [recordings, setRecordings] = useState<Partial<Record<RecordingKind, Take | null>>>({});
  // Takes that were saved even though something after them failed.
  const [uploaded, setUploaded] = useState<Partial<Record<RecordingKind, Take | null>>>({});
  const [recordingNow, setRecordingNow] = useState<RecordingKind | null>(null);

  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const photoCount = kept.length + added.length;
  const busy = saving || navigating;
  const cannotSave = busy || readingPhotos || recordingNow !== null;

  function changeRecording(kind: RecordingKind, take: Take | null) {
    if (take) previews.current.add(take.preview);
    setRecordings((current) => ({ ...current, [kind]: take }));
    setUnsaved(true);
  }

  async function choosePhotos(files: File[]) {
    if (files.length === 0) return;
    setError(undefined);
    setReadingPhotos(true);
    const room = LIMITS.photos - photoCount;
    const photos: NewPhoto[] = [];
    let unreadable = 0;
    for (const file of files.slice(0, room)) {
      try {
        const blob = await shrinkPhoto(file);
        const preview = URL.createObjectURL(blob);
        previews.current.add(preview);
        photos.push({ key: crypto.randomUUID(), blob, preview });
      } catch {
        unreadable++;
      }
    }
    if (photos.length > 0) {
      setAdded((current) => [...current, ...photos]);
      setUnsaved(true);
    }
    if (unreadable > 0) setError("We couldn't open that picture. Try a JPG or PNG.");
    else if (files.length > room) setError(`You can add up to ${LIMITS.photos} pictures a day.`);
    setReadingPhotos(false);
  }

  /** Returns a message if something failed. */
  async function save(): Promise<string | undefined> {
    const supabase = createClient();
    const fields = { title: title.trim(), body, mood, entry_date: date };
    const update = () =>
      supabase.from("diary_entries").update(fields).eq("id", entryId).select("id");

    if (exists) {
      const { data, error } = await update();
      if (error) return OFFLINE;
      if (data.length === 0) return "This page was deleted somewhere else. Copy your text before leaving.";
    } else {
      const { error } = await supabase.from("diary_entries").insert({ id: entryId, ...fields });
      if (error?.code === "23505") {
        // Either our last try did reach the database, or another page has this date.
        const { data, error: retryError } = await update();
        if (retryError) return OFFLINE;
        if (data.length === 0) {
          return "You already have a page for this day. Copy your text, then refresh to open it.";
        }
      } else if (error) {
        return OFFLINE;
      }
      setExists(true);
    }

    const failed = (what: string) =>
      `Your writing is saved, but ${what} isn't. Press Save page to try again.`;

    for (const position of removed) {
      if (!(await removeMedia(supabase, userId, entryId, "photo", position))) return failed("a picture");
      setRemoved((current) => current.filter((item) => item !== position));
    }

    const used = new Set(kept.map((photo) => photo.position));
    for (const photo of added) {
      const position = [0, 1, 2].find((slot) => !used.has(slot));
      if (position === undefined) return `You can add up to ${LIMITS.photos} pictures a day.`;
      if (!(await uploadMedia(supabase, userId, entryId, "photo", position, photo.blob))) {
        return failed("a picture");
      }
      used.add(position);
      setAdded((current) => current.filter((item) => item.key !== photo.key));
      setKept((current) => [...current, { position, url: photo.preview }]);
    }

    for (const kind of ["voice", "video"] as const) {
      const change = recordings[kind];
      if (change === undefined) continue;
      const done = change
        ? await uploadMedia(supabase, userId, entryId, kind, 0, change.blob, change.seconds)
        : await removeMedia(supabase, userId, entryId, kind, 0);
      if (!done) return failed(`your ${kind} recording`);
      setUploaded((current) => ({ ...current, [kind]: change }));
      setRecordings((current) => ({ ...current, [kind]: undefined }));
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (cannotSave) return;
    if (!title.trim()) return setError("Add a title for this page.");
    if (!mood) return setError("Pick a mood for today.");

    setError(undefined);
    setSaving(true);
    const problem = await save().catch(() => OFFLINE);
    setSaving(false);
    if (problem) return setError(problem);

    setUnsaved(false);
    startNavigation(() => {
      router.replace(`/diary/${date}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="grid gap-5">
        <input
          aria-label="Page title"
          placeholder="Title of this page"
          value={title}
          maxLength={LIMITS.title}
          onChange={(event) => {
            setTitle(event.target.value);
            setUnsaved(true);
          }}
          className="w-full border-b-2 border-input bg-transparent py-1 font-heading text-3xl font-bold placeholder:text-muted-foreground"
        />

        <fieldset>
          <legend className="mb-2 font-bold">Mood</legend>
          <div className="flex flex-wrap gap-2.5">
            {MOODS.map((option) => (
              <label
                key={option}
                className="flex min-h-11 cursor-pointer items-center rounded-full border-2 bg-card px-4 capitalize has-checked:border-foreground has-checked:bg-sticky has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
              >
                <input
                  type="radio"
                  name="mood"
                  value={option}
                  checked={mood === option}
                  onChange={() => {
                    setMood(option);
                    setUnsaved(true);
                  }}
                  className="sr-only"
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <textarea
            aria-label="Diary text"
            value={body}
            maxLength={LIMITS.body}
            onChange={(event) => {
              setBody(event.target.value);
              setUnsaved(true);
            }}
            className="lined-paper block min-h-96 w-full resize-y"
          />
          <p className={cn("mt-2 text-muted-foreground", body.length >= LIMITS.body && "font-bold text-destructive")}>
            {body.length.toLocaleString("en-US")} of {LIMITS.body.toLocaleString("en-US")} characters
          </p>
        </div>
      </div>

      <div className="grid gap-5">
        {(["voice", "video"] as const).map((kind) => {
          const take = recordings[kind] !== undefined ? recordings[kind] : uploaded[kind];
          return (
            <Recorder
              key={kind}
              kind={kind}
              take={take ?? null}
              saved={take === undefined ? (entry?.[kind] ?? null) : null}
              disabled={busy || (recordingNow !== null && recordingNow !== kind)}
              onRecording={(on) => {
                setRecordingNow(on ? kind : null);
                if (on) setUnsaved(true);
              }}
              onChange={(change) => changeRecording(kind, change)}
            />
          );
        })}

      <section className="rounded-lg border bg-card p-5">
        <h2 className="text-2xl">Pictures</h2>
        <div className="my-4 flex flex-wrap gap-4 empty:hidden">
          {kept.map((photo) => (
            <Polaroid key={`${photo.position}-${photo.url}`} url={photo.url} alt="Picture on this page">
              <RemoveButton
                disabled={busy}
                onClick={() => {
                  setKept((current) => current.filter((item) => item !== photo));
                  setRemoved((current) => [...current, photo.position]);
                  setUnsaved(true);
                }}
              />
            </Polaroid>
          ))}
          {added.map((photo) => (
            <Polaroid key={photo.key} url={photo.preview} alt="New picture, not saved yet">
              <RemoveButton
                disabled={busy}
                onClick={() => setAdded((current) => current.filter((item) => item !== photo))}
              />
            </Polaroid>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>{photoCount} of {LIMITS.photos}</p>
          <label
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center rounded-lg border-2 border-foreground px-4 font-bold hover:bg-muted has-focus-visible:outline-3 has-focus-visible:outline-offset-2",
              (busy || readingPhotos || photoCount >= LIMITS.photos) && "pointer-events-none opacity-50",
            )}
          >
            {readingPhotos ? "Opening…" : "Add picture"}
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              disabled={busy || readingPhotos || photoCount >= LIMITS.photos}
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                void choosePhotos(files);
              }}
              className="sr-only"
            />
          </label>
        </div>
      </section>
      </div>

      <div className="grid gap-4 lg:col-span-2">
        <p role="alert" className="font-bold text-destructive empty:hidden">{error}</p>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={cannotSave}>
            {busy ? "Saving…" : "Save page"}
          </Button>
          {entry && (
            <Button asChild variant="outline">
              <Link href={`/diary/${date}`}>Cancel</Link>
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

function RemoveButton(props: React.ComponentProps<"button">) {
  return (
    <button type="button" className="min-h-11 w-full cursor-pointer underline disabled:opacity-50" {...props}>
      Remove
    </button>
  );
}
