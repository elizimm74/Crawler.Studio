"use client";
// A banner when testing can't work right now (2026-11-29, founder: "make sure analyses are actually
// working"). Reads /api/status (the worker reports its own AI-key status, migration 0032).
//   customers: one calm sentence, nothing to do
//   admins:    what's wrong + exactly how to fix it (never the key itself)
// Shown only on the pages where people start or watch tests. Re-checks every minute.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Details = { ai?: string; detail?: string; checkedAt?: string; seenAt?: string; version?: string | null; key?: { present: boolean; length: number; last4: string; looksLikeKey: boolean; kind?: string; hiddenChars?: boolean } };
type Status = { state: "ok" | "paused" | "offline" | "unknown"; details?: Details };

const PAGES = ["/dashboard", "/onboarding", "/app", "/run"];
const ago = (iso?: string) => {
  if (!iso) return "never";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
};

export default function TestingStatus() {
  const path = usePathname() ?? "";
  const show = PAGES.some((p) => path === p || path.startsWith(p + "/"));
  const [s, setS] = useState<Status | null>(null);

  useEffect(() => {
    if (!show) return;
    let alive = true;
    const load = () =>
      fetch("/api/status")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => alive && d && setS(d))
        .catch(() => null);
    void load();
    const t = window.setInterval(load, 60_000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [show]);

  if (!show || !s || s.state === "ok" || s.state === "unknown") return null;
  const d = s.details;
  return (
    <div role="status" className="status-banner" data-state={s.state}>
      <p className="font-semibold">{s.state === "paused" ? "Testing is paused for a few minutes." : "Our test machine is restarting."}</p>
      <p className="mt-0.5 text-sm">
        {s.state === "paused"
          ? "We're fixing something on our side. New tests will start again shortly, and nothing is taken from your plan."
          : "New tests will start again in a few minutes. Nothing is taken from your plan."}
      </p>
      {d && (
        <div className="mt-3 rounded-xl bg-white/70 p-3 text-xs leading-relaxed text-fg">
          <p className="font-semibold">Admin only: how to fix this</p>
          {s.state === "paused" ? (
            <>
              <p className="mt-1">
                Anthropic {d.ai === "missing" ? "has no key from" : "rejects the AI key on"} the worker (Railway).
                {d.key?.present && (
                  <>
                    {" "}
                    The worker&apos;s key ends in <b>…{d.key.last4}</b> and is {d.key.length} characters long.
                    {d.key.kind && d.key.kind !== "api"
                      ? ` It's ${d.key.kind === "admin" ? "an ADMIN key" : d.key.kind === "oauth" ? "a Claude subscription token" : "not a normal API key"}: make a normal API key in the console (API keys → Create key) instead.`
                      : ""}
                    {d.key.hiddenChars ? " It was pasted with extra spaces or quotes (we strip them, but check the value)." : ""}
                  </>
                )}{" "}
                Last check {ago(d.checkedAt)}.
              </p>
              <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                <li>console.anthropic.com → API keys → Create key (check the workspace has credit under Billing).</li>
                <li>Railway → the worker service → Variables → ANTHROPIC_API_KEY → paste ONLY the key (no quotes, no spaces).</li>
                <li>Deploy. This banner clears itself within a minute of the worker accepting the key.</li>
              </ol>
            </>
          ) : (
            <p className="mt-1">
              The worker hasn&apos;t checked in since {ago(d.seenAt)}. Open Railway → the worker service → Deployments and look at the latest logs (a crash, or the service is
              stopped / out of trial credit).
            </p>
          )}
          {d.version && <p className="mt-1 text-faint">Worker version {d.version}</p>}
        </div>
      )}
    </div>
  );
}
