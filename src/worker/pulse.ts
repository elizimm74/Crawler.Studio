// The founder's pulse, run inside the worker (it's always on):
//   - every 20s: post new events (payments, subscribers, sign-ups, failures...) to Slack
//   - once a day at DIGEST_HOUR (default 21 = 9pm) in DIGEST_TZ: post the daily report
// Does nothing unless SLACK_WEBHOOK_URL is set. A message that Slack refuses is retried later;
// events older than a day are dropped quietly (so turning Slack on later doesn't flood your phone).
import type { SupabaseClient } from "@supabase/supabase-js";
import { CHANNELS, channelFor, formatDigest, formatEvent, postSlack, webhookFor, type Digest, type OpsEvent } from "../lib/ops";

const EVENT_MS = 20_000;
const DIGEST_CHECK_MS = 60_000;
const MAX_AGE_MS = 24 * 3600_000;

// "2026-11-22" and the hour (0-23) right now in the founder's time zone.
export function localNow(tz: string, now = new Date()): { date: string; hour: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

export function startPulse(db: SupabaseClient, log: (msg: string, extra?: Record<string, unknown>) => void) {
  const on = CHANNELS.filter((c) => webhookFor(c));
  if (!on.length) {
    log("pulse off (no SLACK_WEBHOOK_URL or SLACK_WEBHOOK_SALES/GROWTH/ALERTS/DIGEST)");
    return;
  }
  const tz = process.env.DIGEST_TZ || "America/New_York";
  const hour = Math.min(23, Math.max(0, Number(process.env.DIGEST_HOUR ?? 21)));
  const skip = new Set((process.env.SLACK_SKIP ?? "").split(",").map((s) => s.trim()).filter(Boolean)); // e.g. "signup,waitlist"
  // so "today" in the database matches yours (awaited via .then: Supabase requests only send when awaited)
  db.from("ops_state").upsert({ key: "tz", value: tz }).then(({ error }) => error && log("pulse: saving time zone failed", { error: error.message }));

  let busy = false;
  async function events() {
    if (busy) return;
    busy = true;
    try {
      const { data, error } = await db.rpc("ops_claim_events", { p_limit: 20 });
      if (error) return log("pulse: claim failed", { error: error.message });
      for (const e of (data ?? []) as OpsEvent[]) {
        if (skip.has(e.kind) || Date.now() - new Date(e.created_at).getTime() > MAX_AGE_MS) continue;
        const text = formatEvent(e);
        if (text && !(await postSlack(text, webhookFor(channelFor(e.kind))))) {
          await db.rpc("ops_unclaim_event", { p_id: e.id }); // try again next round
          log("pulse: Slack refused a message, will retry", { kind: e.kind });
          break;
        }
      }
    } catch (err) {
      log("pulse: events error", { error: (err as Error).message });
    } finally {
      busy = false;
    }
  }

  async function digest() {
    try {
      const now = localNow(tz);
      if (now.hour < hour) return;
      const { data: mine } = await db.rpc("ops_claim_digest", { p_day: now.date });
      if (!mine) return; // already posted today (or another worker is doing it)
      const { data, error } = await db.rpc("ops_digest", { p_day: now.date });
      if (error || !data) return log("pulse: digest failed", { error: error?.message });
      const { data: sources } = await db.rpc("ops_sources", { p_day: now.date }); // optional extra line
      if (!(await postSlack(formatDigest({ ...(data as Digest), sources: (sources as Record<string, number>) ?? undefined }), webhookFor("digest")))) log("pulse: Slack refused the daily report");
    } catch (err) {
      log("pulse: digest error", { error: (err as Error).message });
    }
  }

  // Watch the worker's own health (written by health.ts into ops_state "worker") and tell #alerts when it changes.
  let lastAi: string | null = null;
  let lastOffline: boolean | null = null;
  async function health() {
    try {
      const { data } = await db.from("ops_state").select("value").eq("key", "worker").maybeSingle();
      const v = data?.value as { ai?: string; detail?: string; seenAt?: string } | undefined;
      if (!v) return;
      const bad = v.ai === "rejected" || v.ai === "missing";
      if (lastAi !== null && bad !== (lastAi === "rejected" || lastAi === "missing")) {
        const t = formatEvent({ id: 0, kind: bad ? "ai_down" : "ai_back", data: { detail: v.detail }, created_at: new Date().toISOString() });
        if (t && !skip.has("ai")) await postSlack(t, webhookFor("alerts"));
      }
      lastAi = v.ai ?? null;
      // "offline" only matters from a SECOND worker's point of view; this worker is alive by definition, so we only
      // report if the heartbeat it wrote is old (e.g. after a long stall).
      const offline = v.seenAt ? Date.now() - new Date(v.seenAt).getTime() > 15 * 60_000 : false;
      if (lastOffline !== null && offline !== lastOffline) {
        const t = formatEvent({ id: 0, kind: offline ? "worker_offline" : "worker_back", data: {}, created_at: new Date().toISOString() });
        if (t && !skip.has("ai")) await postSlack(t, webhookFor("alerts"));
      }
      lastOffline = offline;
    } catch (err) {
      log("pulse: health error", { error: (err as Error).message });
    }
  }

  setInterval(events, EVENT_MS).unref();
  setInterval(health, 5 * 60_000).unref();
  void health();
  setInterval(digest, DIGEST_CHECK_MS).unref();
  void events();
  log("pulse on", { tz, digestHour: hour, skip: [...skip], channels: on });
}
