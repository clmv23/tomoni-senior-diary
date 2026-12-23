"use client";

import { useRouter } from "next/navigation";
import { ConfirmDelete } from "@/components/confirm-delete";
import { DIARY_BUCKET, allPaths } from "@/lib/diary";
import { createClient } from "@/lib/supabase/client";

export function DeleteEntry({ userId, entryId }: { userId: string; entryId: string }) {
  const router = useRouter();

  async function remove() {
    const supabase = createClient();
    // Files first: if this fails, the page is still there and can be deleted again.
    const files = await supabase.storage.from(DIARY_BUCKET).remove(allPaths(userId, entryId));
    if (files.error) throw files.error;
    const page = await supabase.from("diary_entries").delete().eq("id", entryId);
    if (page.error) throw page.error;
  }

  return (
    <ConfirmDelete
      thing="page"
      description="Your writing, recordings and pictures for this day will be gone for good."
      remove={remove}
      leave={() => router.refresh()}
    />
  );
}
