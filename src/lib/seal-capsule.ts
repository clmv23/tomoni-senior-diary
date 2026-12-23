import type { SupabaseClient } from "@supabase/supabase-js";
import { CAPSULE_BUCKET, DIARY_BUCKET } from "@/lib/diary";

export type CapsuleDraft = { id: string; title: string; letter: string; openOn: string; entryIds: string[] };

/** "unknown" means the connection dropped and we can't tell yet if the capsule was sealed. */
export type SealResult = { status: "sealed" } | { status: "failed" | "unknown"; message: string };

const COPIES_AT_ONCE = 4;
const OFFLINE = "Your capsule wasn't sealed. Check your connection and try again.";
const UNKNOWN =
  "The connection dropped while sealing, so your capsule may already be sealed. Press Check again when you're back online.";

/** Reasons raised by seal_capsule() in the database. */
const REASONS: Record<string, string> = {
  invalid_open_date: "Pick an open date from tomorrow onward, up to 50 years from now.",
  entry_not_found: "One of your chosen pages was deleted. Go back to Pages and choose again.",
  media_copy_missing: "One of your pages changed while sealing. Try again.",
};

/**
 * Copies the files first, then the database saves the whole capsule at once or not at all.
 * Safe to repeat with the same draft: one id can only ever make one capsule.
 * `mayBeSealed` is true when the last try ended as "unknown".
 */
export async function sealCapsule(
  supabase: SupabaseClient,
  draft: CapsuleDraft,
  mayBeSealed: boolean,
  onCopied: (done: number, total: number) => void,
): Promise<SealResult> {
  const failed = (message: string): SealResult => ({ status: "failed", message });

  const isSealed = async () => {
    const { data, error } = await supabase.from("capsules").select("id").eq("id", draft.id).maybeSingle();
    return error ? null : data !== null;
  };

  if (mayBeSealed) {
    const sealed = await isSealed();
    if (sealed) return { status: "sealed" };
    if (sealed === null) return { status: "unknown", message: UNKNOWN };
  }

  const media = await supabase.from("entry_media").select("entry_id, path").in("entry_id", draft.entryIds);
  if (media.error) return failed(OFFLINE);
  const files = media.data.map(({ path }: { path: string }) => ({
    from: path,
    // <user>/<page>/<slot> becomes <user>/<capsule>/<page>/<slot>
    to: path.replace("/", `/${draft.id}/`),
  }));

  // Clears copies from an earlier try, and cleans up if this one fails.
  const removeCopies = async () => {
    if (files.length === 0) return true;
    const { error } = await supabase.storage.from(CAPSULE_BUCKET).remove(files.map((file) => file.to));
    return !error;
  };

  if (!(await removeCopies())) return failed(OFFLINE);
  onCopied(0, files.length);
  const waiting = [...files];
  let done = 0;
  let copyFailed = false;
  await Promise.all(
    Array.from({ length: COPIES_AT_ONCE }, async () => {
      for (let file = waiting.shift(); file && !copyFailed; file = waiting.shift()) {
        const { error } = await supabase.storage
          .from(DIARY_BUCKET)
          .copy(file.from, file.to, { destinationBucket: CAPSULE_BUCKET });
        if (error) copyFailed = true;
        else onCopied(++done, files.length);
      }
    }),
  );
  if (copyFailed) {
    await removeCopies();
    return failed(OFFLINE);
  }

  const { error } = await supabase.rpc("seal_capsule", {
    p_capsule_id: draft.id,
    p_title: draft.title,
    p_letter: draft.letter,
    p_open_on: draft.openOn,
    p_entry_ids: draft.entryIds,
  });
  if (!error) return { status: "sealed" };

  // The answer may have been lost after the capsule was saved, so ask before saying it failed.
  const after = await isSealed();
  if (after) return { status: "sealed" };
  if (after === null) {
    return { status: "unknown", message: UNKNOWN };
  }
  await removeCopies();
  return failed(REASONS[error.message] ?? OFFLINE);
}
