"use client";
// "NEW SIMULATION", screen 1 of the first-run path (2026-11-29 brief: homepage -> address -> product ->
// audience -> run -> result):
//   1. What are you testing? ONE big address box (live site, preview link or localhost via LocalHelp).
//      We CHECK it (/api/check-url) and ask "Is this your product?" with our guess of the kind of
//      site (editable). Can't reach it? Say so and allow "Continue anyway" (the real browser gets in
//      more often). App screenshots, a video/ad or just an idea are the secondary choices underneath.
//   2. FIRST TIME ONLY: "About you" questions, one per screen, all optional.
// Then /app takes over: review what we found -> who is it for -> run (cost shown by the button).
// The address is never silently dropped: it travels in the link (?url=) through sign-up to /app.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { AUTH_ENABLED } from "@/lib/supabase/config";
import AboutQuestions, { ABOUT_SCREENS } from "@/components/AboutQuestions";
import { Arrow } from "@/components/landing/UrlForm";
import { firstTouch, type About } from "@/lib/insights";
import { CATEGORIES, type Category } from "@/lib/category";
import type { FocusId } from "@/lib/productTypes";
import GitHubImport from "@/components/GitHubImport";
import LocalHelp, { isLocalAddress } from "@/components/LocalHelp";

type Kind = "website" | "app" | "store" | "idea" | "video";
type Check = { ok: true; url: string; host: string; title?: string; category: Category; note?: string } | { ok: false; problem: string };

export default function Onboarding({ startUrl, startKind = "website", mind, preset, firstTime = false }: { startUrl: string; startKind?: Kind; mind?: string; preset?: string; firstTime?: boolean }) {
  const router = useRouter();
  const noSite = startKind === "app" || startKind === "idea" || startKind === "video";
  const [kind, setKind] = useState<Kind>(noSite || startKind === "store" ? startKind : "website");
  const [url, setUrl] = useState(startUrl);
  const [check, setCheck] = useState<Check | null>(null);
  const [checking, setChecking] = useState(false);
  const [category, setCategory] = useState<Category>(startKind === "store" ? "ecommerce" : "other");
  const focus: FocusId[] = ["buy"]; // what to learn is picked on the run screen
  const [what, setWhat] = useState(""); // filled from a GitHub README; editable on the review screen
  const [busy, setBusy] = useState(false);
  // the address comes FIRST; app / ad / idea are the secondary choices under the box
  const [step, setStep] = useState<0 | 1 | 2 | 3>(1);
  const [about, setAbout] = useState<About>({});
  const steps = 1 + (firstTime ? ABOUT_SCREENS : 0);
  const [aq, setAq] = useState(0); // which about-you question is showing (step 3)
  const shown = step === 3 ? 2 + aq : 1; // "step N of M" as the person sees it
  const audience = ""; // picked in the wizard's audience step
  const site = kind === "website" || kind === "store";
  const autoChecked = useRef(false);
  const [local, setLocal] = useState(isLocalAddress(startUrl)); // show the localhost helper

  async function runCheck(target = url) {
    if (target.trim().length < 4) return;
    // localhost can't be reached from the cloud: explain the tunnel instead of a confusing error
    if (isLocalAddress(target)) {
      setLocal(true);
      setCheck(null);
      return;
    }
    setChecking(true);
    setCheck(null);
    try {
      const res = await fetch("/api/check-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: target }) });
      const data = (await res.json()) as Check;
      setCheck(data);
      if (data.ok) {
        setUrl(data.url.replace(/^https:\/\//, "").replace(/\/$/, ""));
        // a store keeps "online store" unless we can tell it's clothing
        if ((kind !== "store" && startKind !== "store") || data.category === "clothing") setCategory(data.category);
        if (data.category === "app") setKind("app");
      }
    } catch {
      setCheck({ ok: false, problem: "We couldn't check that address right now. You can still continue." });
    } finally {
      setChecking(false);
    }
  }
  // Every step starts at the top of the page (and so does arriving from the home page).
  useEffect(() => {
    const top = () => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    top();
    const t = window.setTimeout(top, 120); // again after the page change has settled
    return () => window.clearTimeout(t);
  }, [step]);

  // Came from the home page with a URL? Check it straight away.
  useEffect(() => {
    if (startUrl && !autoChecked.current) {
      autoChecked.current = true;
      void runCheck(startUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "couldn't reach" is allowed through: the real test uses a full browser, which gets into more sites.
  const unreachable = check && !check.ok && /reach|check that address/.test(check.problem);
  const canNext = !site || Boolean(check?.ok) || Boolean(unreachable);

  async function finish(skipAbout = false) {
    setBusy(true);
    const engine = site ? CATEGORIES[category].engine : kind;
    const testKind: Kind = engine === "app" && site ? "app" : site ? (engine as Kind) : kind;
    const finalUrl = check?.ok ? check.url : url.trim();
    const answers = { kind: testKind, url: site ? finalUrl : "", what, when: "", who: audience, category: site ? category : undefined, focus };
    const signup = firstTime ? { ...(skipAbout ? {} : about), ...firstTouch(), kind: testKind } : null;
    if (AUTH_ENABLED) {
      const { data } = await supabaseBrowser().auth.getUser();
      if (data.user) {
        await supabaseBrowser().auth.updateUser({ data: { onboarded: true, onboarding: answers } }).catch(() => null);
        if (signup) await supabaseBrowser().rpc("save_signup_answers", { p: signup }).then(() => null, () => null);
      } else {
        try {
          localStorage.setItem("crawler-onboarding", JSON.stringify({ ...answers, signup, t: Date.now() }));
        } catch {
          // storage blocked: the answers just aren't saved to the account
        }
      }
    }
    const params = new URLSearchParams(
      testKind === "video" ? { kind: "video" } : testKind === "app" ? { kind: "app" } : testKind === "idea" ? { kind: "idea" } : testKind === "store" ? { url: finalUrl, type: "store" } : { url: finalUrl },
    );
    if (audience) params.set("for", audience);
    const whatHint = what.trim() || (category === "clothing" && site ? "A clothing brand" : "");
    if (whatHint) params.set("what", whatHint);
    if (focus.length) params.set("focus", focus.join(","));
    if (mind) params.set("mind", mind);
    if (preset) params.set("preset", preset);
    router.push(`/app?${params}`); // signed out → sign-up first, then the test starts
  }

  // after the address: brand-new accounts answer the short "about you" questions, everyone else goes
  // straight to the test wizard (product review -> audience -> run)
  const next = () => (firstTime ? setStep(3) : void finish());
  const nextLabel = kind === "video" ? "Next: add the video" : kind === "app" ? "Next: add screenshots" : kind === "idea" ? "Next: describe your idea" : "Continue to the test";

  return (
    <div className="mx-auto max-w-2xl">
      {steps > 1 && <div className="mx-auto flex max-w-xs gap-2" aria-label={`Step ${shown} of ${steps}`}>
        {Array.from({ length: steps }, (_, i) => i + 1).map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= shown ? "bg-accent" : "bg-line"}`} />
        ))}
      </div>}

      {step === 1 && (
        <section className="mt-12" aria-labelledby="ob-q1">
          {steps > 1 && <p className="t-label">step {shown} of {steps}</p>}
          <h1 id="ob-q1" className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            {site ? "What are you testing?" : kind === "video" ? "Testing a video or ad." : kind === "idea" ? "Testing an idea." : "Testing a mobile app."}
          </h1>
          {site && <p className="mt-3 text-muted">Paste the address. A live site, a preview link, or one running on your computer.</p>}

          {site ? (
            <>
              <form
                className="mt-8 flex flex-col gap-2 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (check?.ok) next();
                  else void runCheck();
                }}
              >
                <label htmlFor="ob-url" className="sr-only">
                  Your website address
                </label>
                <div className="relative flex-1">
                  <span className="field-prefix pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-mono text-sm" aria-hidden>
                    https://
                  </span>
                  <input
                    id="ob-url"
                    value={url.replace(/^https?:\/\//i, "")}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setCheck(null);
                    }}
                    placeholder="yourwebsite.com"
                    className="field h-14 pl-20 text-base"
                    inputMode="url"
                    autoComplete="url"
                    autoFocus={!startUrl}
                    aria-describedby="ob-url-status"
                  />
                </div>
                {!check?.ok && (
                  <button type="submit" disabled={checking || url.trim().length < 4} aria-busy={checking} className="btn btn-secondary h-14 px-6">
                    {checking ? "Checking…" : "Check site"}
                  </button>
                )}
              </form>

              {!check?.ok && (
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <button type="button" aria-expanded={local} onClick={() => setLocal((v) => !v)} className="btn btn-text h-10 px-0 text-sm">
                    Only on your computer (localhost)?
                  </button>
                  <GitHubImport
                    onPick={(live, _repo, about) => {
                      if (about && !what) setWhat(about.slice(0, 200)); // the README's own words pre-fill "what is it"
                      const v = live.replace(/^https?:\/\//, "").replace(/\/$/, "");
                      setUrl(v);
                      void runCheck(v);
                    }}
                  />
                </div>
              )}
              {local && !check?.ok && (
                <div className="mt-4">
                  <LocalHelp
                    typed={url}
                    onUse={(tunnel) => {
                      setLocal(false);
                      setUrl(tunnel);
                      void runCheck(tunnel);
                    }}
                  />
                </div>
              )}
              <div id="ob-url-status" aria-live="polite" className="mt-4">
                {checking && <p className="text-sm text-muted">Opening {url.replace(/^https?:\/\//, "")}…</p>}
                {check && !check.ok && (
                  <p role="alert" className="rounded-xl border border-line-strong bg-subtle p-4 text-sm">
                    {check.problem}
                  </p>
                )}
                {check?.ok && (
                  <div className="card p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="t-label">Is this your product?</p>
                        <p className="mt-1 truncate text-lg font-medium">{check.title || check.host}</p>
                        <p className="truncate font-mono text-sm text-muted">{check.url.replace(/^https?:\/\//, "")}</p>
                      </div>
                      <button type="button" className="btn btn-text h-10 shrink-0 text-sm" onClick={() => setCheck(null)}>
                        Not it? Edit
                      </button>
                    </div>
                    {check.note && <p className="mt-3 text-sm text-muted">{check.note}</p>}
                    <fieldset className="mt-5">
                      <legend className="text-sm font-medium">
                        What kind of site is it? <span className="font-normal text-faint">our guess, change it if it&apos;s wrong</span>
                      </legend>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(Object.keys(CATEGORIES) as Category[])
                          .filter((c) => c !== "app")
                          .map((c) => (
                            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className="chip">
                              {CATEGORIES[c].label}
                            </button>
                          ))}
                      </div>
                      {CATEGORIES[category].engine === "store" && (
                        <p className="mt-3 text-xs text-faint">Store tests open a product page and add it to the cart. They never check out or pay. (Beta)</p>
                      )}
                    </fieldset>
                  </div>
                )}
              </div>

              {unreachable && !check?.ok && (
                <p className="mt-3 text-sm text-muted">The full test opens your site in a real browser, which gets into more sites than this quick check. You can continue, or fix the address.</p>
              )}
              <button type="button" disabled={!canNext || busy} aria-busy={busy} onClick={next} className="btn btn-primary mt-8 h-14 w-full text-base">
                {busy ? "Opening…" : unreachable && !check?.ok ? "Continue anyway" : check?.ok ? "Yes, that's it" : "Continue"}
                <Arrow />
              </button>
            </>
          ) : (
            <>
              <p className="mt-6 text-lg text-muted">
                {kind === "video"
                  ? "Next you'll drop in your TikTok, Reel, Short or ad. Simulated viewers decide when they'd swipe, and whether they'd tap through."
                  : kind === "idea"
                  ? "Next you'll describe it in a few lines: what it is, who it's for, and the price if you have one. Simulated customers tell you if they'd want it, and why not."
                  : "Next you'll drop in screenshots of your onboarding and paywall, in order."}
              </p>
              <button type="button" disabled={busy} aria-busy={busy} onClick={next} className="btn btn-primary mt-8 h-14 w-full text-base">
                {nextLabel}
                <Arrow />
              </button>
            </>
          )}

          <div className="mt-10 border-t border-line pt-6">
            <p className="text-sm text-muted">{site ? "No website yet? Test something else:" : "Something else?"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["website", "app", "idea", "video"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={k === "website" ? site : kind === k}
                  onClick={() => setKind(k === "website" && kind === "store" ? "store" : k)}
                  className="chip"
                >
                  {k === "website" ? "Website or store" : k === "app" ? "Mobile app (screenshots)" : k === "idea" ? "Just an idea" : "Video or ad"}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {step === 3 && (
        <AboutQuestions
          about={about}
          setAbout={setAbout}
          offset={1}
          total={steps}
          onIndex={setAq}
          bar={false}
          onBack={() => setStep(1)}
          onFinish={() => void finish()}
          busy={busy}
          finishLabel={nextLabel}
        />
      )}
    </div>
  );
}

// One single-choice question as tap-to-pick chips (tap again to unpick).
export function Choice({ legend, options, value, onPick }: { legend: string; options: Record<string, string>; value?: string; onPick: (v: string) => void }) {
  return (
    <fieldset className="mt-8">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {Object.entries(options).map(([v, label]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onPick(v)} className="chip">
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
