/** Limits for the Free User. The database enforces the same numbers. */
export const LIMITS = { title: 120, body: 5000, photos: 3 };

export const MOODS = ["happy", "proud", "calm", "hopeful", "nervous", "tired", "sad"] as const;
export type Mood = (typeof MOODS)[number];

export const VLOG_TEMPLATE = `Hi, day ___ ng senior year!

Ngayong araw, 

Best part ng araw ko: 

Medyo mahirap yung: 

Note to self: `;

export type Photo = { position: number; url: string | null };

export type Entry = {
  id: string;
  title: string;
  body: string;
  mood: Mood;
  entry_date: string;
  photos: Photo[];
};

export const DIARY_BUCKET = "diary-media";

/** Must match entry_media.path in the database. */
export const photoPath = (userId: string, entryId: string, position: number) =>
  `${userId}/${entryId}/photo-${position}`;

/** Every file a page can have, used when deleting the page. */
export const allPaths = (userId: string, entryId: string) =>
  ["photo-0", "photo-1", "photo-2", "voice-0", "video-0"].map(
    (slot) => `${userId}/${entryId}/${slot}`,
  );
