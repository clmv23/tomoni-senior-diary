"use client";

import { useState, useTransition } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** `remove` throws if it failed. `leave` then updates the screen. */
export function ConfirmDelete({
  thing,
  description,
  remove,
  leave,
}: {
  thing: "page" | "capsule";
  description: string;
  remove: () => Promise<void>;
  leave: () => void;
}) {
  const [leaving, startLeaving] = useTransition();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string>();
  const busy = deleting || leaving;

  async function confirm() {
    setError(undefined);
    setDeleting(true);
    try {
      await remove();
      startLeaving(leave);
    } catch {
      setError(`This ${thing} wasn't fully deleted. Check your connection and try again.`);
    }
    setDeleting(false);
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="border-destructive text-destructive hover:text-destructive">
          Delete {thing}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-2xl">Delete this {thing}?</AlertDialogTitle>
          <AlertDialogDescription className="text-base">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <p role="alert" className="font-bold text-destructive empty:hidden">{error}</p>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Keep {thing}</AlertDialogCancel>
          <Button
            disabled={busy}
            onClick={confirm}
            className="bg-destructive text-white hover:bg-destructive/85"
          >
            {busy ? "Deleting…" : `Delete ${thing}`}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
