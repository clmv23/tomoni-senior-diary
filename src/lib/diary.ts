/** Limits for the Free User. The database enforces the same numbers. */
export const LIMITS = {
  title: 120,
  body: 5000,
  photos: 3,
  seconds: { voice: 180, video: 60 },
};

export const MOODS = ["happy", "proud", "calm", "hopeful", "nervous", "tired", "sad"] as const;
export type Mood = (typeof MOODS)[number];

export const VLOG_TEMPLATE = `Hi, day ___ ng senior year!

Ngayong araw, 

Best part ng araw ko: 

Medyo mahirap yung: 

Note to self: `;

export type Photo = { position: number; url: string | null };

export type RecordingKind = keyof typeof LIMITS.seconds;
export type Recording = { path: string; seconds: number };

export type Entry = {
  id: string;
  title: string;
  body: string;
  mood: Mood;
  entry_date: string;
  photos: Photo[];
  voice: Recording | null;
  video: Recording | null;
};

export const DIARY_BUCKET = "diary-media";

/** Must match entry_media.path in the database. */
export const mediaPath = (
  userId: string,
  entryId: string,
  kind: "photo" | RecordingKind,
  position: number,
) => `${userId}/${entryId}/${kind}-${position}`;

/** 75 becomes "1:15". */
export const formatSeconds = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** Every file a page can have, used when deleting the page. */
export const allPaths = (userId: string, entryId: string) =>
  ["photo-0", "photo-1", "photo-2", "voice-0", "video-0"].map(
    (slot) => `${userId}/${entryId}/${slot}`,
  );
