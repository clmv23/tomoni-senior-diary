import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/env";

/** For the browser. Uses the public key, so Row Level Security always applies. */
export const createClient = () => createBrowserClient(env.supabaseUrl, env.supabaseKey);
