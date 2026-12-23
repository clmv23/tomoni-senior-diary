import "server-only";
import { DIARY_BUCKET, type Entry } from "@/lib/diary";
import { createClient } from "@/lib/supabase/server";

const PHOTO_LINK_SECONDS = 300;

type Row = Omit<Entry, "photos"> & {
  entry_media: { kind: string; position: number; path: string }[];
};

/** Row Level Security limits this to the logged-in user's own page. */
export async function getEntry(date: string): Promise<Entry | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("diary_entries")
    .select("id, title, body, mood, entry_date, entry_media (kind, position, path)")
    .eq("entry_date", date)
    .maybeSingle<Row>();
  if (error) throw new Error(`Could not load the diary page: ${error.message}`);
  if (!data) return null;

  const { entry_media, ...entry } = data;
  const photos = entry_media
    .filter((media) => media.kind === "photo")
    .sort((a, b) => a.position - b.position);
  if (photos.length === 0) return { ...entry, photos: [] };

  // If signing fails, the page still opens and the photo shows a short message.
  const { data: links } = await supabase.storage
    .from(DIARY_BUCKET)
    .createSignedUrls(photos.map((photo) => photo.path), PHOTO_LINK_SECONDS);

  return {
    ...entry,
    photos: photos.map(({ position, path }) => ({
      position,
      url: links?.find((link) => link.path === path)?.signedUrl || null,
    })),
  };
}
