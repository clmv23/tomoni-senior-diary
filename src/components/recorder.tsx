"use client";

import { useEffect, useRef, useState } from "react";
import { SavedRecording } from "@/components/saved-recording";
import { Button } from "@/components/ui/button";
import { LIMITS, formatSeconds, type Recording, type RecordingKind } from "@/lib/diary";

export type Take = { blob: Blob; seconds: number; preview: string };

const TITLES = { voice: "Voice", video: "Video" };

// MP4 comes first because it plays on the most phones and computers.
const FORMATS = {
  voice: ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"],
  video: ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"],
};

function explain(error: unknown, kind: RecordingKind) {
  const device = kind === "voice" ? "microphone" : "camera and microphone";
  switch (error instanceof Error ? error.name : "") {
    case "NotAllowedError":
      return `Tomoni can't use your ${device}. Allow it in your browser settings, then try again.`;
    case "NotFoundError":
      return `We couldn't find a ${device} on this device.`;
    case "NotReadableError":
      return `Another app may be using your ${device}. Close it, then try again.`;
    default:
      return "Recording didn't start. Try again, or use another browser.";
  }
}

export function Recorder({
  kind,
  saved,
  take,
  disabled,
  onRecording,
  onChange,
}: {
  kind: RecordingKind;
  saved: Recording | null;
  take: Take | null;
  disabled: boolean;
  onRecording: (on: boolean) => void;
  onChange: (take: Take | null) => void;
}) {
  const limit = LIMITS.seconds[kind];
  const [phase, setPhase] = useState<"idle" | "starting" | "recording">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string>();
  const [stream, setStream] = useState<MediaStream | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      // Turns the camera light off when the student leaves the page.
      mounted.current = false;
      const recorder = recorderRef.current;
      if (recorder?.state === "recording") recorder.stop();
    };
  }, []);

  async function start() {
    setError(undefined);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      return setError("Recording doesn't work here. Open Tomoni on a secure (https) page in an updated browser.");
    }

    setPhase("starting");
    onRecording(true);
    const giveUp = (reason: unknown) => {
      setPhase("idle");
      onRecording(false);
      setError(explain(reason, kind));
    };

    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video:
          kind === "video" && {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 24, max: 30 },
          },
      });
    } catch (reason) {
      if (mounted.current) giveUp(reason);
      return;
    }
    const release = () => media.getTracks().forEach((track) => track.stop());
    if (!mounted.current) return release();

    try {
      const recorder = new MediaRecorder(media, {
        mimeType: FORMATS[kind].find((format) => MediaRecorder.isTypeSupported(format)),
        audioBitsPerSecond: 64_000,
        ...(kind === "video" && { videoBitsPerSecond: 900_000 }),
      });
      const chunks: Blob[] = [];
      const startedAt = performance.now();
      const seconds = () => (performance.now() - startedAt) / 1000;

      const timer = setInterval(() => {
        setElapsed(Math.min(limit, seconds()));
        if (seconds() >= limit && recorder.state === "recording") recorder.stop();
      }, 200);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      // Also runs when the time is up or the microphone is unplugged.
      recorder.onstop = () => {
        clearInterval(timer);
        release();
        recorderRef.current = null;
        if (!mounted.current) return;
        const length = Math.min(limit, Math.max(1, Math.round(seconds())));
        const type = (recorder.mimeType || chunks[0]?.type || "").split(";")[0];
        const blob = new Blob(chunks, { type });
        setStream(null);
        setPhase("idle");
        onRecording(false);
        if (blob.size === 0) return setError("Nothing was recorded. Try again.");
        onChange({ blob, seconds: length, preview: URL.createObjectURL(blob) });
      };

      recorder.start(1000);
      recorderRef.current = recorder;
      setElapsed(0);
      setStream(media);
      setPhase("recording");
    } catch (reason) {
      release();
      giveUp(reason);
    }
  }

  const recording = phase === "recording";
  const hasRecording = Boolean(take || saved);

  return (
    <section aria-label={`${TITLES[kind]} recording`} className="grid gap-3 rounded-lg border bg-card p-5">
      <h2 className="text-2xl">{TITLES[kind]}</h2>

      {recording && kind === "video" && (
        <video
          ref={(element) => {
            if (element && element.srcObject !== stream) element.srcObject = stream;
          }}
          autoPlay
          muted
          playsInline
          aria-label="Camera preview"
          className="w-full -scale-x-100 rounded-md bg-black"
        />
      )}
      {!recording && take && kind === "video" && (
        <video src={take.preview} controls playsInline aria-label="New video" className="w-full rounded-md bg-black" />
      )}
      {!recording && take && kind === "voice" && (
        <audio src={take.preview} controls aria-label="New voice recording" className="w-full" />
      )}
      {!recording && !take && saved && <SavedRecording key={saved.path} kind={kind} recording={saved} />}

      {recording && (
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-border">
          <div className="h-full bg-destructive" style={{ width: `${(elapsed / limit) * 100}%` }} />
        </div>
      )}
      <p role="status" className="sr-only">{recording ? "Recording" : ""}</p>
      <p role="alert" className="font-bold text-destructive empty:hidden">{error}</p>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="tabular-nums">
          {recording
            ? `${formatSeconds(elapsed)} of ${formatSeconds(limit)}`
            : take
              ? `${formatSeconds(take.seconds)}, not saved yet`
              : saved
                ? "Saved"
                : `Up to ${limit / 60} ${limit === 60 ? "minute" : "minutes"}`}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {hasRecording && phase === "idle" && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(null)}
              className="min-h-11 cursor-pointer px-1 underline disabled:opacity-50"
            >
              Remove
            </button>
          )}
          {recording ? (
            <Button
              type="button"
              onClick={() => recorderRef.current?.stop()}
              className="bg-destructive text-white hover:bg-destructive/85"
            >
              Stop
            </Button>
          ) : (
            <Button type="button" variant="outline" disabled={disabled || phase === "starting"} onClick={start}>
              {phase === "starting" ? "Starting…" : hasRecording ? "Record again" : `Record ${kind}`}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
