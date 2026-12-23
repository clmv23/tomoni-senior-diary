import type { SupabaseClient } from "@supabase/supabase-js";
import { DIARY_BUCKET, mediaPath, type RecordingKind } from "@/lib/diary";

type MediaKind = "photo" | RecordingKind;

/** Removes one file and its record. Safe to repeat. Returns false if it failed. */
export async function removeMedia(
  supabase: SupabaseClient,
  userId: string,
  entryId: string,
  kind: MediaKind,
  position: number,
) {
  const row = await supabase.from("entry_media").delete().match({ entry_id: entryId, kind, position });
  if (row.error) return false;
  const file = await supabase.storage
    .from(DIARY_BUCKET)
    .remove([mediaPath(userId, entryId, kind, position)]);
  return !file.error;
}

/** Puts a file in its slot, replacing what was there. Returns false if it failed. */
export async function uploadMedia(
  supabase: SupabaseClient,
  userId: string,
  entryId: string,
  kind: MediaKind,
  position: number,
  blob: Blob,
  seconds?: number,
) {
  // Also clears anything left by an earlier try that did not finish.
  if (!(await removeMedia(supabase, userId, entryId, kind, position))) return false;
  const file = await supabase.storage
    .from(DIARY_BUCKET)
    .upload(mediaPath(userId, entryId, kind, position), blob, { contentType: blob.type });
  if (file.error) return false;
  const row = await supabase.from("entry_media").insert({
    entry_id: entryId,
    kind,
    position,
    size_bytes: blob.size,
    ...(seconds === undefined ? {} : { duration_seconds: seconds }),
  });
  return !row.error;
}
