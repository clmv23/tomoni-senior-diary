"use client";

import { useEffect, useState } from "react";
import { Thumbnail } from "@/components/thumbnail";
import { formatDate } from "@/lib/dates";
import { DIARY_BUCKET, LIMITS } from "@/lib/diary";
import type { PageChoice } from "@/lib/entries";
import { createClient } from "@/lib/supabase/client";

const LINK_SECONDS = 300;

export function PagePicker({
  pages,
  picked,
  onChange,
}: {
  pages: PageChoice[];
  picked: string[];
  onChange: (picked: string[]) => void;
}) {
  const [links, setLinks] = useState(new Map<string, string>());

  // Asked for here, not when the form opens: writing the letter can outlast a private link.
  useEffect(() => {
    let active = true;
    const paths = pages.flatMap((page) => page.photoPath ?? []);
    if (paths.length === 0) return;
    void createClient()
      .storage.from(DIARY_BUCKET)
      .createSignedUrls(paths, LINK_SECONDS)
      .then(({ data }) => {
        if (!active || !data) return;
        setLinks(new Map(data.flatMap(({ path, signedUrl }) => (path && signedUrl ? [[path, signedUrl]] : []))));
      });
    return () => {
      active = false;
    };
  }, [pages]);

  if (pages.length === 0) return <p>You have no diary pages yet. You can still seal just your letter.</p>;

  return (
    <fieldset>
      <legend className="mb-3">
        Pick the pages to keep. We save a copy, so later diary edits won&apos;t change it.
      </legend>
      {pages.map((page) => {
        const checked = picked.includes(page.id);
        return (
          <label
            key={page.id}
            className="flex min-h-20 cursor-pointer items-center gap-4 border-b px-1 py-3 hover:bg-muted has-disabled:opacity-50"
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={!checked && picked.length >= LIMITS.capsulePages}
              onChange={() => onChange(checked ? picked.filter((id) => id !== page.id) : [...picked, page.id])}
              className="size-6 flex-none accent-foreground"
            />
            {page.photoPath && <Thumbnail url={links.get(page.photoPath) ?? null} />}
            <span className="min-w-0">
              <span className="block font-bold [overflow-wrap:anywhere]">{page.title}</span>
              <span className="text-muted-foreground">{formatDate(page.entry_date, { dateStyle: "long" })}</span>
            </span>
          </label>
        );
      })}
      <p className="mt-3 text-muted-foreground" role="status">
        {picked.length} chosen{picked.length >= LIMITS.capsulePages && `. That's the most one capsule can hold.`}
      </p>
    </fieldset>
  );
}
