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
import { firstTouch, type About } from "@/lib/insights";
import AboutQuestions, { ABOUT_SCREENS } from "@/components/AboutQuestions";

export default function Welcome({ next, name }: { next: string; name: string }) {
  const router = useRouter();
  const [about, setAbout] = useState<About>({});
  const [working, setWorking] = useState("");
  const [busy, setBusy] = useState(false);

  async function finish(skip = false) {
    setBusy(true);
    const supabase = supabaseBrowser();
    await supabase.auth.updateUser({ data: { onboarded: true, ...(working.trim() && !skip ? { working: working.trim().slice(0, 200) } : {}) } }).catch(() => null);
    await supabase.rpc("save_signup_answers", { p: { ...(skip ? {} : about), ...firstTouch() } }).then(() => null, () => null);
    router.push(next);
    router.refresh();
  }

  // ONE QUESTION PER SCREEN (2026-11-29, founder): "What are you working on?" first, then the
  // about-you questions one by one (AboutQuestions). All optional; "Skip all" goes straight on.
  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-4">
        <p className="t-label">welcome{name ? `, ${name}` : ""} · 20 seconds</p>
        <button type="button" disabled={busy} onClick={() => void finish(true)} className="btn btn-text h-10 text-sm">
          Skip all
        </button>
      </div>
      <AboutQuestions
        about={about}
        setAbout={setAbout}
        intro={{ title: "What are you working on?", placeholder: "e.g. a meal planner app for busy parents", value: working, onChange: setWorking }}
        offset={0}
        total={ABOUT_SCREENS + 1}
        onFinish={() => void finish()}
        busy={busy}
        finishLabel="Go to my dashboard"
      />
    </div>
  );
}
