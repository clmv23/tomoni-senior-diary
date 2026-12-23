"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
import { DIARY_BUCKET, allPaths } from "@/lib/diary";
import { createClient } from "@/lib/supabase/client";

export function DeleteEntry({ userId, entryId }: { userId: string; entryId: string }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string>();
  const busy = deleting || refreshing;

  async function remove() {
    setError(undefined);
    setDeleting(true);
    try {
      const supabase = createClient();
      // Files first: if this fails, the page is still there and can be deleted again.
      const files = await supabase.storage.from(DIARY_BUCKET).remove(allPaths(userId, entryId));
      if (files.error) throw files.error;
      const page = await supabase.from("diary_entries").delete().eq("id", entryId);
      if (page.error) throw page.error;
      startRefresh(() => router.refresh());
    } catch {
      setError("This page wasn't fully deleted. Check your connection and try again.");
    }
    setDeleting(false);
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="border-destructive text-destructive hover:text-destructive">
          Delete page
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-2xl">Delete this page?</AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            Your writing, recordings and pictures for this day will be gone for good.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <p role="alert" className="font-bold text-destructive empty:hidden">{error}</p>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Keep page</AlertDialogCancel>
          <Button
            disabled={busy}
            onClick={remove}
            className="bg-destructive text-white hover:bg-destructive/85"
          >
            {busy ? "Deleting…" : "Delete page"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
