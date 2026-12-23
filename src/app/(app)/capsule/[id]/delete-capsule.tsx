"use client";

import { useRouter } from "next/navigation";
import { ConfirmDelete } from "@/components/confirm-delete";
import { CAPSULE_BUCKET } from "@/lib/diary";
import { createClient } from "@/lib/supabase/client";

export function DeleteCapsule({ id, sealed }: { id: string; sealed: boolean }) {
  const router = useRouter();

  async function remove() {
    const supabase = createClient();
    const { data: paths, error } = await supabase.rpc("delete_capsule", { p_capsule_id: id });
    if (error) throw error;
    // The capsule is already gone, so nobody can read these files. Try twice to free the space.
    if (paths.length === 0) return;
    const bucket = supabase.storage.from(CAPSULE_BUCKET);
    const files = await bucket.remove(paths);
    if (files.error) await bucket.remove(paths);
  }

  return (
    <ConfirmDelete
      thing="capsule"
      description={
        "The letter, pages, pictures and recordings inside will be gone for good" +
        (sealed ? ", even if you haven't opened it yet." : ".")
      }
      remove={remove}
      leave={() => router.replace("/capsule")}
    />
  );
}
