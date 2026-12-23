"use client";

import { useState } from "react";

/** A small polaroid. Decoration only, so a photo that fails to load stays blank. */
export function Thumbnail({ url }: { url: string | null }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return (
    <span className="block w-16 flex-none -rotate-2 bg-white p-1 pb-3 shadow-[0_2px_7px_#4b371f45]">
      <span className="block aspect-square bg-muted">
        {url && failedUrl !== url && (
          // Private links expire in minutes, so next/image must not cache them.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" onError={() => setFailedUrl(url)} className="size-full object-cover" />
        )}
      </span>
    </span>
  );
}
