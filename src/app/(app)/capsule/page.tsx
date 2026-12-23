import type { Metadata } from "next";
import Link from "next/link";
import { Envelope } from "@/components/envelope";
import { Button } from "@/components/ui/button";
import { getCapsules, type Capsule } from "@/lib/capsules";
import { formatMoment } from "@/lib/dates";
import { requireUser } from "@/lib/user";

export const metadata: Metadata = { title: "Time capsules" };

export default async function CapsulesPage() {
  await requireUser();
  const { sealed, opened } = await getCapsules();

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Time capsules</h1>
        <Button asChild>
          <Link href="/capsule/new">Make a capsule</Link>
        </Button>
      </div>
      {sealed.length + opened.length === 0 && (
        <p>No capsules yet. Write a letter to your future self and lock it until a day you choose.</p>
      )}
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {sealed.map((capsule) => <Card key={capsule.id} capsule={capsule} status="Sealed until" />)}
        {opened.map((capsule) => <Card key={capsule.id} capsule={capsule} status="Opened" open />)}
      </ul>
    </div>
  );
}

function Card({ capsule, status, open }: { capsule: Capsule; status: string; open?: boolean }) {
  return (
    <li className="min-w-0">
      <Link
        href={`/capsule/${capsule.id}`}
        className="grid h-full content-between gap-4 rounded-lg border bg-card p-6 hover:border-foreground"
      >
        <Envelope open={open} className="mx-auto w-44" />
        <span>
          <span className="block font-heading text-2xl leading-tight font-bold [overflow-wrap:anywhere]">
            {capsule.title}
          </span>
          <span className="mt-1 block">{status} {formatMoment(capsule.open_at)}</span>
        </span>
      </Link>
    </li>
  );
}
