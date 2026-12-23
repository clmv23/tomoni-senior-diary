import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Countdown } from "@/components/countdown";
import { EntryView } from "@/components/entry-view";
import { Envelope } from "@/components/envelope";
import { getCapsule } from "@/lib/capsules";
import { formatMoment } from "@/lib/dates";
import { requireUser } from "@/lib/user";
import { DeleteCapsule } from "./delete-capsule";
import { OpenButton } from "./open-button";

export const metadata: Metadata = { title: "Time capsule" };

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/;

export default async function CapsulePage({ params }: PageProps<"/capsule/[id]">) {
  await requireUser();
  const { id } = await params;
  const found = UUID.test(id) ? await getCapsule(id) : null;
  if (!found) notFound();
  const { capsule, contents } = found;
  const openDate = formatMoment(capsule.open_at);

  if (!contents) {
    return (
      <div className="mt-5 grid justify-items-center gap-5 text-center">
        <Envelope className="w-72 max-w-full" />
        <h1 className="text-4xl [overflow-wrap:anywhere]">{capsule.title}</h1>
        <Countdown openAt={capsule.open_at} now={serverNow()} whenReady={<OpenButton />} />
        <p>Opens {openDate}, 12:00 AM Philippine time</p>
        <DeleteCapsule id={capsule.id} sealed />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-4xl [overflow-wrap:anywhere]">{capsule.title}</h1>
        <p className="mt-1 text-muted-foreground">Opened {openDate}</p>
      </div>
      <section aria-label="Letter" className="rounded-lg border bg-card p-6">
        <p className="max-w-prose whitespace-pre-wrap [overflow-wrap:anywhere]">{contents.letter}</p>
      </section>
      {contents.entries.length > 0 && (
        <ul className="grid items-start gap-6 md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
          {contents.entries.map((entry) => (
            <li key={entry.id} className="min-w-0 rounded-lg border bg-card p-5">
              <EntryView entry={entry} compact />
            </li>
          ))}
        </ul>
      )}
      <div>
        <DeleteCapsule id={capsule.id} sealed={false} />
      </div>
    </div>
  );
}

const serverNow = () => Date.now();
