"use client";
// The WELCOME step: what a brand-new account sees right after signing up (before the dashboard).
// Order (2026-11-28, founder): landing "Start free" -> sign up -> THIS -> dashboard, where they
// connect GitHub or start a simulation. Everything here is optional (Skip works), and it only asks
// about the person, not about a test: tests start from the dashboard.
// Saves: user_metadata.onboarded (so it isn't shown again) + what they're working on, and the
// "about you" answers + where they first came from (save_signup_answers, migration 0018).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { AGES, GOALS, HEARD, ROLES, STAGES, firstTouch, type About } from "@/lib/insights";
import { Choice } from "@/components/Onboarding";
import { Arrow } from "@/components/landing/UrlForm";

export default function Welcome({ next, name }: { next: string; name: string }) {
  const router = useRouter();
  const [about, setAbout] = useState<About>({});
  const [working, setWorking] = useState("");
  const [busy, setBusy] = useState(false);
  const pick = (k: keyof About, v: string) => setAbout((a) => ({ ...a, [k]: a[k] === v ? undefined : v }));

  async function finish(skip = false) {
    setBusy(true);
    const supabase = supabaseBrowser();
    await supabase.auth.updateUser({ data: { onboarded: true, ...(working.trim() && !skip ? { working: working.trim().slice(0, 200) } : {}) } }).catch(() => null);
    await supabase.rpc("save_signup_answers", { p: { ...(skip ? {} : about), ...firstTouch() } }).then(() => null, () => null);
    router.push(next);
    router.refresh();
  }

  return (
    <form
      className="mx-auto max-w-2xl"
      onSubmit={(e) => {
        e.preventDefault();
        void finish();
      }}
    >
      <p className="t-label">welcome{name ? `, ${name}` : ""} · optional · 20 seconds</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Let&apos;s set you up.</h1>
      <p className="mt-3 text-muted">
        A few taps so Crawler fits you. Next, your dashboard: connect your GitHub repos or start a simulation on a website, app, ad or idea.
      </p>

      <label className="mt-8 block">
        <span className="text-sm font-medium">
          What are you working on? <span className="font-normal text-faint">optional</span>
        </span>
        <input
          value={working}
          onChange={(e) => setWorking(e.target.value.slice(0, 200))}
          placeholder="e.g. a meal planner app for busy parents"
          className="field mt-3"
        />
      </label>
      <Choice legend="What describes you best?" options={ROLES} value={about.role} onPick={(v) => pick("role", v)} />
      <Choice legend="Where is your product?" options={STAGES} value={about.stage} onPick={(v) => pick("stage", v)} />
      <Choice legend="What do you want most?" options={GOALS} value={about.goal} onPick={(v) => pick("goal", v)} />
      <Choice legend="Your age" options={Object.fromEntries(AGES.map((a) => [a, a]))} value={about.age} onPick={(v) => pick("age", v)} />
      <Choice legend="Where did you hear about Crawler?" options={HEARD} value={about.heard} onPick={(v) => pick("heard", v)} />
      {about.heard === "other" && (
        <input
          value={about.heardOther ?? ""}
          onChange={(e) => setAbout((a) => ({ ...a, heardOther: e.target.value.slice(0, 80) }))}
          placeholder="Where? e.g. a newsletter, a Discord, a podcast"
          className="field mt-3"
          aria-label="Where did you hear about Crawler"
        />
      )}

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={busy} aria-busy={busy} className="btn btn-primary h-14 flex-1 text-base">
          {busy ? "Opening your dashboard…" : "Go to my dashboard"}
          {!busy && <Arrow />}
        </button>
        <button type="button" disabled={busy} onClick={() => void finish(true)} className="btn btn-ghost h-14 px-6 text-base">
          Skip
        </button>
      </div>
      <p className="mt-4 text-center text-xs text-faint">
        Crawler is for people 13 and older. We only look at these answers as totals, never sell them, and never show them publicly.
      </p>
    </form>
  );
}
