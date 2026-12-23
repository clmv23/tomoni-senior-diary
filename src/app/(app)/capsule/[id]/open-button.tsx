"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

/** Asks the database again. It decides if the capsule is really open. */
export function OpenButton() {
  const router = useRouter();
  const [opening, startOpening] = useTransition();
  return (
    <Button disabled={opening} onClick={() => startOpening(() => router.refresh())}>
      {opening ? "Opening…" : "Open capsule"}
    </Button>
  );
}
