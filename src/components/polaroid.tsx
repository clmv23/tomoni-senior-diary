"use client";

import { useState } from "react";

export function Polaroid({
  url,
  alt,
  caption,
  children,
}: {
  url: string | null;
  alt: string;
  caption?: string;
  children?: React.ReactNode;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const broken = !url || failedUrl === url;

  return (
    <figure className="w-36 bg-white p-2 shadow-[0_2px_7px_#4b371f45] odd:-rotate-2 even:rotate-1 sm:w-40">
      {broken ? (
        <p className="grid aspect-square place-items-center bg-muted p-2 text-center text-sm">
          Photo didn&apos;t load. Refresh the page.
        </p>
      ) : (
        // Private links expire in minutes, so next/image must not cache them.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={alt}
          onError={() => setFailedUrl(url)}
          className="aspect-square w-full object-cover"
        />
      )}
      <figcaption className="min-h-7 pt-1 text-center font-heading text-lg leading-tight font-bold">
        {caption}
      </figcaption>
      {children}
    </figure>
  );
}
