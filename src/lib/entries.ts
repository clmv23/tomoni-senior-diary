import "server-only";
import { addMonths } from "@/lib/dates";
import { DIARY_BUCKET, excerpt, type Entry, type Mood, type RecordingKind } from "@/lib/diary";
import { createClient } from "@/lib/supabase/server";

// Row Level Security limits every query here to the logged-in user's own pages.

const PHOTO_LINK_SECONDS = 300;

export type MediaRow = { kind: string; position: number; path: string; duration_seconds: number | null };
export type EntryRow = Omit<Entry, "photos" | "voice" | "video"> & { entry_media: MediaRow[] };

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** If signing fails, the page still opens and the photos show a short message. */
async function photoLinks(supabase: Supabase, bucket: string, paths: string[]) {
  if (paths.length === 0) return new Map<string, string>();
  const { data } = await supabase.storage
    .from(bucket)
    .createSignedUrls(paths, PHOTO_LINK_SECONDS);
  return new Map(data?.flatMap(({ path, signedUrl }) => (path && signedUrl ? [[path, signedUrl]] : [])));
}

const photosOf = (media: MediaRow[]) =>
  media.filter((item) => item.kind === "photo").sort((a, b) => a.position - b.position);

/** Turns database rows into pages. Also used for the copies inside an opened capsule. */
export async function toEntries(supabase: Supabase, bucket: string, rows: EntryRow[]): Promise<Entry[]> {
  const links = await photoLinks(
    supabase,
    bucket,
    rows.flatMap((row) => photosOf(row.entry_media).map((photo) => photo.path)),
  );
  return rows.map(({ entry_media, ...fields }) => {
    const recording = (kind: RecordingKind) => {
      const media = entry_media.find((item) => item.kind === kind);
      return media ? { bucket, path: media.path, seconds: media.duration_seconds ?? 0 } : null;
    };
    return {
      ...fields,
      voice: recording("voice"),
      video: recording("video"),
      photos: photosOf(entry_media).map(({ position, path }) => ({ position, url: links.get(path) ?? null })),
    };
  });
}

export async function getEntry(date: string): Promise<Entry | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("diary_entries")
    .select("id, title, body, mood, entry_date, entry_media (kind, position, path, duration_seconds)")
    .eq("entry_date", date)
    .maybeSingle<EntryRow>();
  if (error) throw new Error(`Could not load the diary page: ${error.message}`);
  if (!data) return null;

  const [entry] = await toEntries(supabase, DIARY_BUCKET, [data]);
  return entry;
}

/** Dates in this month (YYYY-MM) that have a page. */
export async function getWrittenDates(month: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("diary_entries")
    .select("entry_date")
    .gte("entry_date", `${month}-01`)
    .lt("entry_date", `${addMonths(month, 1)}-01`)
    .overrideTypes<{ entry_date: string }[], { merge: false }>();
  if (error) throw new Error(`Could not load the calendar: ${error.message}`);
  return new Set(data.map((entry) => entry.entry_date));
}

export type RecentEntry = {
  id: string;
  title: string;
  mood: Mood;
  entry_date: string;
  excerpt: string;
  photoUrl: string | null;
};

export async function getRecentEntries(limit: number): Promise<RecentEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("diary_entries")
    .select("id, title, body, mood, entry_date, entry_media (kind, position, path, duration_seconds)")
    .order("entry_date", { ascending: false })
    .limit(limit)
    .overrideTypes<EntryRow[], { merge: false }>();
  if (error) throw new Error(`Could not load recent pages: ${error.message}`);

  const entries = data.map(({ entry_media, body, ...entry }) => ({
    ...entry,
    excerpt: excerpt(body),
    path: photosOf(entry_media)[0]?.path,
  }));
  const links = await photoLinks(supabase, DIARY_BUCKET, entries.flatMap(({ path }) => (path ? [path] : [])));
  return entries.map(({ path, ...entry }) => ({
    ...entry,
    photoUrl: (path && links.get(path)) || null,
  }));
}

export type PageChoice = { id: string; title: string; entry_date: string; photoPath: string | null };

/** Every page, newest first, for choosing what goes in a capsule. */
export async function getPageChoices(): Promise<PageChoice[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("diary_entries")
    .select("id, title, entry_date, entry_media (kind, position, path, duration_seconds)")
    .order("entry_date", { ascending: false })
    .overrideTypes<Omit<EntryRow, "body" | "mood">[], { merge: false }>();
  if (error) throw new Error(`Could not load your pages: ${error.message}`);
  return data.map(({ entry_media, ...page }) => ({ ...page, photoPath: photosOf(entry_media)[0]?.path ?? null }));
}
