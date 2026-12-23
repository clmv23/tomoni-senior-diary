import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Call this in every private page and action. Sends visitors to /login. */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  const name: unknown = claims.user_metadata?.display_name;
  return {
    id: claims.sub,
    displayName: typeof name === "string" && name ? name : "senior",
  };
});
