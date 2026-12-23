import "server-only";
import { createClient } from "@/lib/supabase/server";

export type SealedCapsule = { id: string; title: string; open_at: string };

/** The sealed capsule that opens soonest. The database keeps its contents locked. */
export async function getNextCapsule(): Promise<SealedCapsule | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("capsules")
    .select("id, title, open_at")
    .gt("open_at", new Date().toISOString())
    .order("open_at")
    .limit(1)
    .maybeSingle<SealedCapsule>();
  if (error) throw new Error(`Could not load the capsule: ${error.message}`);
  return data;
}
