"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

/** Returns a message if it failed. */
async function openSession(): Promise<string | undefined> {
  const offline = "Your diary didn't open. Check your connection, then try again.";
  const { auth } = createClient();

  // Keep the current session if there is one, so nobody loses their diary.
  const { data, error } = await auth.getUser();
  if (data.user) return;
  if (error?.name === "AuthRetryableFetchError") return offline;
  if (error && error.name !== "AuthSessionMissingError") await auth.signOut({ scope: "local" });

  const guest = await auth.signInAnonymously();
  if (guest.error?.code === "anonymous_provider_disabled") {
    return "Guest sessions are off. In Supabase, open Authentication > Sign In / Providers and turn on Allow anonymous sign-ins.";
  }
  if (guest.error) return offline;
}

// Shared, so running the effect twice never makes two guests.
let opening: Promise<string | undefined> | undefined;

export function GuestSession() {
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    let active = true;
    opening ??= openSession();
    opening
      .catch(() => "Your diary didn't open. Try again.")
      .then((message) => {
        opening = undefined;
        if (!active) return;
        if (message) setProblem(message);
        else window.location.replace("/dashboard");
      });
    return () => {
      active = false;
    };
  }, []);

  if (!problem) return <h1 className="text-3xl" role="status">Opening your diary…</h1>;
  return (
    <>
      <h1 className="text-3xl">Your diary didn&apos;t open</h1>
      <p role="alert" className="mt-3 mb-5">{problem}</p>
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </>
  );
}
