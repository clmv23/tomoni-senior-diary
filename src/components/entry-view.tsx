import { Polaroid } from "@/components/polaroid";
import { SavedRecording } from "@/components/saved-recording";
import { formatDate } from "@/lib/dates";
import type { Entry } from "@/lib/diary";
import { cn } from "@/lib/utils";

/** One diary page, for reading. `compact` is the smaller version beside the calendar. */
export function EntryView({ entry, compact = false }: { entry: Entry; compact?: boolean }) {
  const date = entry.entry_date;
  const Heading = compact ? "h2" : "h1";
  const recordings = (entry.voice || entry.video) && (
    <div className="grid max-w-md gap-4">
      {entry.voice && <SavedRecording kind="voice" recording={entry.voice} />}
      {entry.video && <SavedRecording kind="video" recording={entry.video} />}
    </div>
  );
  return (
    <article className={cn("grid", compact ? "gap-4" : "gap-6")}>
      <div>
        <Heading className={cn("[overflow-wrap:anywhere]", compact ? "text-3xl" : "text-4xl")}>{entry.title}</Heading>
        <p className="mt-1 text-muted-foreground">{compact && `${formatDate(date, { dateStyle: "long" })}. `}Feeling {entry.mood}</p>
      </div>
      {entry.photos.length > 0 && (
        <div className="flex flex-wrap gap-5">
          {entry.photos.map((photo) => (
            <Polaroid
              key={photo.position}
              url={photo.url}
              alt={`Picture ${photo.position + 1} from ${formatDate(date, { dateStyle: "long" })}`}
              caption={formatDate(date, { month: "short", day: "numeric" })}
            />
          ))}
        </div>
      )}
      {!compact && recordings}
      {entry.body.trim() && (
        <p className={cn("whitespace-pre-wrap [overflow-wrap:anywhere]", !compact && "lined-paper")}>{entry.body}</p>
      )}
      {compact && recordings}
    </article>
  );
}
