import type { Mood } from "@/lib/diary";

const STAR = "M32.0 7.0L41.7 19.7L56.7 25.0L47.7 38.1L47.3 54.0L32.0 49.5L16.7 54.0L16.3 38.1L7.3 25.0L22.3 19.7Z";

/** Ink colors. Also used to tint paper notes. */
export const MOOD_INK: Record<Mood, string> = {
  happy: "#d5831b",
  proud: "#b8392f",
  calm: "#3a7d8a",
  hopeful: "#4b8547",
  nervous: "#7d56a0",
  tired: "#66718a",
  sad: "#3c63a8",
};

const FACES: Record<Mood, React.ReactNode> = {
  happy: <path d="M25 30v2M39 30v2M24 37q8 8 16 0" />,
  proud: <path d="M23 32q2.5-4 5 0M36 32q2.5-4 5 0M24 37h16q-8 10-16 0Z" />,
  calm: <path d="M22 31q3 3 6 0M36 31q3 3 6 0M27 39q5 3 10 0" />,
  hopeful: <path d="M25 32v2M39 32v2M22 27l5-2M42 27l-5-2M26 38q6 5 12 0" />,
  nervous: <path d="M25 31v2M39 31v2M23 40l4.5-3 4.5 3 4.5-3 4.5 3" />,
  tired: <path d="M22 32h6M36 32h6M28 40h8" />,
  sad: <path d="M25 31v2M39 31v2M25 42q7-7 14 0" />,
};

/** The star stamp a teacher puts on your hand. Decoration only: say the mood in text too. */
export function MoodStamp({ mood, className }: { mood: Mood | null; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className} strokeLinejoin="round" strokeLinecap="round">
      {mood ? (
        <>
          <path d={STAR} fill={MOOD_INK[mood]} stroke={MOOD_INK[mood]} strokeWidth="7" />
          <g fill="none" stroke="#fffdf7" strokeWidth="3">{FACES[mood]}</g>
        </>
      ) : (
        <path d={STAR} fill="none" stroke="#a89a80" strokeWidth="2" strokeDasharray="4 5" />
      )}
    </svg>
  );
}
