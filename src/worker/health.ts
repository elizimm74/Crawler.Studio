// WORKER HEALTH (2026-11-29, founder: "make sure analyses are actually working").
// Every test was failing because Anthropic rejected the AI key on the worker (401 invalid x-api-key),
// and nobody could see that without the Railway logs. Now the worker writes its own status into the
// database (ops_state key "worker"), so:
//   - the website can tell people "testing is paused" instead of letting a test fail (ai_status()),
//   - the founder's admin page and Claude can check it from the database.
// It NEVER stores the key: only its length, its last 4 characters and whether it looks like a key.
import type { SupabaseClient } from "@supabase/supabase-js";
import { anthropic, aiKeyFacts } from "../lib/ai";

export type AiState = "ok" | "rejected" | "missing" | "error";

// A key problem (wrong / revoked / missing key), as opposed to a short outage or a busy API.
export const isKeyError = (msg: string) => /authentication_error|invalid x-api-key|401\b|api key/i.test(msg);

const STARTED = new Date().toISOString();
let last: { ai: AiState; detail: string; checkedAt: string } = { ai: "error", detail: "not checked yet", checkedAt: STARTED };

async function save(db: SupabaseClient, log: (m: string, x?: object) => void) {
  const value = {
    ...last,
    key: aiKeyFacts(),
    startedAt: STARTED,
    seenAt: new Date().toISOString(),
    version: (process.env.RAILWAY_GIT_COMMIT_SHA ?? process.env.FLY_IMAGE_REF ?? "").slice(0, 12) || null,
  };
  // .then(): Supabase calls only SEND when awaited or .then()-ed
  await db
    .from("ops_state")
    .upsert({ key: "worker", value })
    .then(({ error }) => error && log("health: saving status failed", { error: error.message }));
}

// Ask Anthropic once (a free call: lists models, uses no AI tokens).
export async function checkAi(db: SupabaseClient, log: (m: string, x?: object) => void): Promise<AiState> {
  const facts = aiKeyFacts();
  if (!facts.present) {
    last = { ai: "missing", detail: "ANTHROPIC_API_KEY is not set on the worker", checkedAt: new Date().toISOString() };
  } else {
    try {
      await anthropic.models.list({ limit: 1 });
      last = { ai: "ok", detail: "", checkedAt: new Date().toISOString() };
    } catch (err) {
      const msg = (err as Error).message.slice(0, 200);
      last = { ai: isKeyError(msg) ? "rejected" : "error", detail: msg, checkedAt: new Date().toISOString() };
    }
  }
  log(last.ai === "ok" ? "anthropic key OK" : "ANTHROPIC KEY PROBLEM: paste a working key into ANTHROPIC_API_KEY on Railway and redeploy", { ai: last.ai, key: facts, detail: last.detail });
  await save(db, log);
  return last.ai;
}

// A test just failed because of the key: say so straight away (don't wait for the next check).
export async function reportKeyError(db: SupabaseClient, log: (m: string, x?: object) => void, msg: string) {
  last = { ai: "rejected", detail: msg.slice(0, 200), checkedAt: new Date().toISOString() };
  await save(db, log);
}

// Start: check now, then every 10 minutes (a fixed key shows as "ok" within 10 minutes even without a restart),
// and refresh "seenAt" every 5 minutes so a stopped worker is visible too.
export function startHealth(db: SupabaseClient, log: (m: string, x?: object) => void) {
  void checkAi(db, log);
  setInterval(() => void checkAi(db, log), 10 * 60_000).unref();
  setInterval(() => void save(db, log), 5 * 60_000).unref();
}
