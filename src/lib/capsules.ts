import "server-only";
import { CAPSULE_BUCKET, type Entry } from "@/lib/diary";
import { toEntries, type EntryRow, type MediaRow } from "@/lib/entries";
import { createClient } from "@/lib/supabase/server";

export type Capsule = { id: string; title: string; open_at: string };

/** The sealed capsule that opens soonest. The database keeps its contents locked. */
export async function getNextCapsule(): Promise<Capsule | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("capsules")
    .select("id, title, open_at")
    .gt("open_at", new Date().toISOString())
    .order("open_at")
    .limit(1)
    .maybeSingle<Capsule>();
  if (error) throw new Error(`Could not load the capsule: ${error.message}`);
  return data;
}

/** Sealed capsules that open soonest first, then opened ones, newest first. */
export async function getCapsules() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("capsules")
    .select("id, title, open_at")
    .order("open_at")
    .overrideTypes<Capsule[], { merge: false }>();
  if (error) throw new Error(`Could not load your capsules: ${error.message}`);
  const now = Date.now();
  const isSealed = (capsule: Capsule) => Date.parse(capsule.open_at) > now;
  return {
    sealed: data.filter(isSealed),
    opened: data.filter((capsule) => !isSealed(capsule)).reverse(),
  };
}

export type CapsuleContents = { letter: string; entries: Entry[] };

type CapsuleRow = Capsule & {
  capsule_letters: { letter: string } | null;
  capsule_entries: (Omit<EntryRow, "entry_media"> & { position: number; capsule_media: MediaRow[] })[];
};

/**
 * `contents` is null while the capsule is sealed. The app doesn't decide that: every
 * capsule has a letter, and the database returns it only after the open date.
 */
export async function getCapsule(
  id: string,
): Promise<{ capsule: Capsule; contents: CapsuleContents | null } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("capsules")
    .select(
      `id, title, open_at, capsule_letters (letter),
      capsule_entries (id, position, title, body, mood, entry_date,
        capsule_media (kind, position, path, duration_seconds))`,
    )
    .eq("id", id)
    .maybeSingle<CapsuleRow>();
  if (error) throw new Error(`Could not load the capsule: ${error.message}`);
  if (!data) return null;

  const { capsule_letters, capsule_entries, ...capsule } = data;
  if (!capsule_letters) return { capsule, contents: null };

  const rows = capsule_entries
    .sort((a, b) => a.position - b.position)
    .map(({ capsule_media, ...entry }) => ({ ...entry, entry_media: capsule_media }));
  return {
    capsule,
    contents: { letter: capsule_letters.letter, entries: await toEntries(supabase, CAPSULE_BUCKET, rows) },
  };
}
