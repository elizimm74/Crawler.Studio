// A Supabase connection with the SECRET key, which skips Row Level Security.
// Used by the WORKER and, in the web app, ONLY by: the Stripe webhook (adds purchased tests), the
// GitHub routes that save an installation / the one-click app setup (api/github/setup, api/github/manifest),
// loadGithub() in src/lib/github.ts (reads the encrypted app settings) and account deletion.
// Never import it anywhere else (pages, components, other API routes).
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

export function supabaseAdmin() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("SUPABASE_SECRET_KEY is missing (needed by the worker and the Stripe webhook).");
  return createClient(SUPABASE_URL, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
