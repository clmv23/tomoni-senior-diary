"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DIARY_BUCKET, formatSeconds, type Recording, type RecordingKind } from "@/lib/diary";
import { createClient } from "@/lib/supabase/client";

const LINK_SECONDS = 300;

/** Asks for a private link only when the student presses Play, so it is always fresh. */
export function SavedRecording({ kind, recording }: { kind: RecordingKind; recording: Recording }) {
  const [url, setUrl] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  async function load() {
    setLoading(true);
    setFailed(false);
    try {
      const { data, error } = await createClient()
        .storage.from(DIARY_BUCKET)
        .createSignedUrl(recording.path, LINK_SECONDS);
      if (error) throw error;
      setUrl(data.signedUrl);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }

  const player = {
    src: url,
    controls: true,
    autoPlay: true,
    onError: () => {
      setUrl(undefined);
      setFailed(true);
    },
  };

  return (
    <div className="grid gap-2">
      {url && kind === "video" && (
        <video {...player} playsInline aria-label="Video recording" className="w-full rounded-md bg-black" />
      )}
      {url && kind === "voice" && <audio {...player} aria-label="Voice recording" className="w-full" />}
      {!url && (
        <Button type="button" variant="outline" onClick={load} disabled={loading} className="justify-self-start">
          {loading ? "Opening…" : `Play ${kind} (${formatSeconds(recording.seconds)})`}
        </Button>
      )}
      <p role="alert" className="font-bold text-destructive empty:hidden">
        {failed && `Your ${kind} didn't open. Press Play to try again.`}
      </p>
    </div>
  );
}
