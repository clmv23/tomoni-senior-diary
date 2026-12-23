import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Call this in every private page. It is the only place that decides who the user is.
 *
 * This module has no login screens. New visitors go to /start, which opens a guest
 * session. When this joins the main Tomoni app, send them to that app's login instead
 * and delete src/app/start.
 */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/start");

  const name: unknown = claims.user_metadata?.display_name;
  return { id: claims.sub, displayName: typeof name === "string" && name ? name : null };
});
