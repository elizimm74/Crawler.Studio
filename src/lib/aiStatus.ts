// "Is testing working right now?" for the API routes (2026-11-29). The worker writes its status
// (src/worker/health.ts) and ai_status() in the database reads it (migration 0032).
// If the AI key is rejected or the worker is offline, we refuse to START an analysis or a test,
// with a clear message, instead of letting it fail a minute later. 'unknown' (an older worker that
// doesn't report yet) never blocks anything.
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export type AiState = "ok" | "paused" | "offline" | "unknown";

export const PAUSED_MESSAGE: Record<"paused" | "offline", string> = {
  paused: "Testing is paused for a few minutes while we fix something on our side. Nothing was used from your plan. Please try again shortly.",
  offline: "Our test machine is restarting. Nothing was used from your plan. Please try again in a few minutes.",
};

export async function aiState(supabase: SupabaseClient): Promise<AiState> {
  const { data, error } = await supabase.rpc("ai_status").then(
    (r) => r,
    () => ({ data: null, error: true }),
  );
  if (error || !data) return "unknown"; // never block because the check itself failed
  const s = (data as { state?: string }).state;
  return s === "ok" || s === "paused" || s === "offline" ? s : "unknown";
}

// Returns a 503 response to send back, or null when it's fine to go ahead.
export async function blockIfPaused(supabase: SupabaseClient): Promise<NextResponse | null> {
  const s = await aiState(supabase);
  if (s === "paused" || s === "offline") return NextResponse.json({ error: PAUSED_MESSAGE[s], paused: s }, { status: 503 });
  return null;
}
