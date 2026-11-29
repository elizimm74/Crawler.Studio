"use client";
// /app: the testing tool. The questions come first (website or app, the URL,
// who it's for), then a 4-step wizard, one decision per screen:
//   1. Questions → we read the site (or the app's screenshots)
//   2. Review    check what we understood
//   3. Audience  pick who reviews it
//   4. Launch    optional extras, then start
// "use client" means this page runs in the browser, so it can react to clicks.
import { Suspense, useEffect, useRef, useState } from "react";
import { paywallFrom } from "@/lib/paywall";
import { useRouter, useSearchParams } from "next/navigation";
import AudiencePicker from "@/components/AudiencePicker";
import ProfileEditor from "@/components/ProfileEditor";
import ExplorePanel from "@/components/ExplorePanel";
import Working from "@/components/Working";
import Onboarding from "@/components/Onboarding";
import { MyMindsCards, SaveMind } from "@/components/dashboard/minds";
import { SizePicker, canPickSize, StarterNote, fitSize, usePlan } from "@/components/dashboard/usePlan";
import AppWizard from "@/components/app/AppWizard";
import VideoWizard from "@/components/video/VideoWizard";
import { Chevron, ErrorNote, Heading, Nav, PRESET_HINT, PresetCard, Stepper, Summary, waitForCrawl } from "@/components/wizard";
import { Arrow } from "@/components/landing/UrlForm";
import { DEFAULT_AUDIENCE, PRESETS } from "@/lib/presets";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { AUTH_ENABLED } from "@/lib/supabase/config";
import type { Audience, Credentials, ExploreSettings, ProductProfile } from "@/lib/types";
import { FOCUS, cleanFocus } from "@/lib/productTypes";
import { IDEA_LIMITS, IDEA_MIN_PITCH, type IdeaInput } from "@/lib/idea";
import type { PlanInfo } from "@/components/dashboard/usePlan";

// "1 of your free tests" / "250 of 800 left this month" for the confirm screen (from the server's my_plan).
function usesLine(plan: PlanInfo | null, customers: number) {
  if (!plan) return "Checking your plan…";
  if (plan.unlimited) return "Admin: no limit";
  if (plan.monthly || plan.packs) return `${customers.toLocaleString("en-US")} customer credits · ${((plan.monthly?.left ?? 0) + (plan.packs ?? 0)).toLocaleString("en-US")} available`;
  return plan.left > 0 ? `1 of your ${plan.left} free test${plan.left === 1 ? "" : "s"}` : "No free tests left: see Pricing";
}

type CrawlInfo = {
  id: string;
  url: string;
  mode?: "store" | "idea";
  pages: { step: string; url: string; title: string; screenshots: string[]; note?: string }[];
};

export default function AppPage() {
  // Suspense: this page reads ?url= from the address bar.
  return (
    <Suspense>
      <Entry />
    </Suspense>
  );
}

// The questions always come first. Then:
//   ?url=...    a website test (the analysis starts right away)
//   ?kind=app   an app test (upload screenshots next)
function Entry() {
  const params = useSearchParams();
  // Answered onboarding before signing up? Save those answers to the account now.
  useEffect(() => {
    let saved: string | null = null;
    try {
      // localStorage (not sessionStorage) so the answers survive the sign-up email opening a new tab
      saved = localStorage.getItem("crawler-onboarding") ?? sessionStorage.getItem("crawler-onboarding");
      localStorage.removeItem("crawler-onboarding");
      sessionStorage.removeItem("crawler-onboarding");
    } catch {}
    if (!saved || !AUTH_ENABLED) return;
    const { signup, t, ...onboarding } = JSON.parse(saved) as { signup?: object | null; t?: number } & Record<string, unknown>;
    if (t && Date.now() - t > 24 * 60 * 60 * 1000) return; // older than a day: stale
    void supabaseBrowser()
      .auth.updateUser({ data: { onboarded: true, onboarding } })
      .catch(() => null);
    // "About you" answers + where they first came from (marketing totals, migration 0018)
    if (signup) void supabaseBrowser().rpc("save_signup_answers", { p: signup }).then(() => null, () => null);
  }, []);

  if (params.get("kind") === "app") return <AppWizard key={params.toString()} />;
  if (params.get("kind") === "video") return <VideoWizard key={params.toString()} />;
  if (params.get("kind") === "idea") return <Wizard key={params.toString()} idea />;
  if (params.get("url")) return <Wizard key={params.toString()} />;
  return <Onboarding startUrl="" />;
}

// idea = "Just an idea": step 1 is a short form instead of a URL (no website is opened).
function Wizard({ idea: ideaMode = false }: { idea?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [idea, setIdea] = useState<IdeaInput>({
    name: (params.get("name") ?? "").slice(0, IDEA_LIMITS.name), // e.g. a GitHub repo's name
    pitch: (params.get("what") ?? "").slice(0, IDEA_LIMITS.pitch),
    who: (params.get("for") ?? "").slice(0, IDEA_LIMITS.who),
    price: "",
    how: "",
    alternatives: "",
  });
  const ideaReady = idea.name.trim().length >= 2 && idea.pitch.trim().length >= IDEA_MIN_PITCH;
  const [step, setStep] = useState(0);
  const [url, setUrl] = useState(params.get("url") ?? "");
  const [busy, setBusy] = useState<null | "analyzing" | "starting">(null);
  const [error, setError] = useState<string | null>(null);
  const [crawl, setCrawl] = useState<CrawlInfo | null>(null);
  const [profile, setProfile] = useState<ProductProfile | null>(null);
  const [suggested, setSuggested] = useState<Audience | null>(null);
  const [audience, setAudience] = useState<Audience>(DEFAULT_AUDIENCE);
  const [presetName, setPresetName] = useState<string>("AI suggestion");
  const [explore, setExplore] = useState<ExploreSettings>({ enabled: false, task: "", access: "public", startUrl: "", reputation: false });
  // The test account stays in this page's memory and is sent only to start the test.
  const [credentials, setCredentials] = useState<Credentials>({ email: "", password: "" });
  const [ownsProduct, setOwnsProduct] = useState(false);
  const launching = useRef(false);
  const [uncertain, setUncertain] = useState(false);
  const autoStarted = useRef(false);
  const plan = usePlan(); // how many customers this account's test gets (25 starter / 100 full)
  // a site on your computer (through a tunnel) starts as a cheap 25-customer quick check
  const tunnel = /\.trycloudflare\.com/i.test(params.get("url") ?? "");
  const [size, setSize] = useState(tunnel ? 25 : 100); // paid plans pick 25 (quick check) / 100 / 250 / 500 / 1,000
  // shown on the launch step: the picked size on paid plans, else what the server will give (25 / 100)
  const customers = canPickSize(plan) ? fitSize(plan, size) : (plan?.customers ?? 100);

  async function analyze(target = url) {
    setBusy("analyzing");
    setError(null);
    try {
      // 1) Queue the analysis. 2) Check every 1.5s until a worker finishes it.
      const res = await fetch("/api/crawls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ideaMode ? { kind: "idea", idea } : { url: target, kind: params.get("type") === "store" ? "store" : "website" }),
      });
      const started = await res.json();
      if (paywallFrom(res.status, started)) return; // no test left / plan needed: the plans sheet opens instead
      if (!res.ok) throw new Error(started.error);
      const data = await waitForCrawl(started.crawlId);
      setCrawl(data.crawl);
      // From onboarding (?for=...): the founder's own "who it's for" beats the AI's guess.
      const forParam = params.get("for");
      const whatParam = params.get("what");
      const focus = cleanFocus((params.get("focus") ?? "").split(","));
      setProfile(
        data.profile
          ? {
              ...data.profile,
              ...(forParam ? { whoItsFor: forParam.slice(0, 400) } : {}),
              ...(whatParam && !ideaMode ? { whatItIs: whatParam.slice(0, 600) } : {}),
              focus: focus.length ? focus : undefined,
            }
          : data.profile,
      );
      setExplore((e) => ({ ...e, task: data.profile?.tryTask || e.task, startUrl: data.crawl.url }));
      if (data.audience) {
        setSuggested(data.audience);
        setAudience(data.audience);
        setPresetName("AI suggestion");
      } else {
        setSuggested(null);
        setPresetName("High school teens");
        setAudience(PRESETS["High school teens"]);
        setError(`We couldn't auto-fill everything. ${data.suggestError ?? ""} Check the details below and fill in what's missing.`);
      }
      setStep(1);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  // Came from the landing page with ?url=...? Start right away.
  useEffect(() => {
    const draft = window.history.state?.crawlerReview;
    if (draft && draft.query === params.toString()) {
      autoStarted.current = true;
      setUrl(draft.crawl.url);
      setCrawl(draft.crawl);
      setProfile(draft.profile);
      setAudience(draft.audience);
      setSuggested(draft.suggested);
      setPresetName(draft.presetName);
      setSize(draft.size);
      setIdea(draft.idea);
      setStep(draft.step);
      if (draft.pending) {
        launching.current = true;
        setUncertain(true);
      }
      return;
    }
    const fromLanding = params.get("url");
    if (fromLanding && !ideaMode && !autoStarted.current) {
      autoStarted.current = true;
      void analyze(fromLanding);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep corrections with this browser history entry. Never store explorer credentials.
  useEffect(() => {
    if (!crawl || !profile) return;
    const draft = { query: params.toString(), crawl, profile, audience, suggested, presetName, size, step, idea, pending: launching.current };
    history.replaceState({ ...history.state, crawlerReview: draft }, "");
  }, [params, crawl, profile, audience, suggested, presetName, size, step, idea]);

  // Re-testing an idea (?from=<analysis id>): start from the words you used last time, so you can
  // change one thing and see who changes their mind.
  useEffect(() => {
    const from = params.get("from");
    if (!ideaMode || !from || !/^[a-z0-9]{4,40}$/i.test(from)) return;
    void fetch(`/api/crawls/${from}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { idea?: Partial<IdeaInput> } | null) => {
        if (d?.idea) setIdea((cur) => ({ ...cur, ...Object.fromEntries(Object.entries(d.idea!).filter(([k, v]) => k in cur && typeof v === "string")) }));
      })
      .catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function launch() {
    if (!crawl || !profile || launching.current || !plan) return;
    launching.current = true;
    const markPending = (pending: boolean) => {
      const draft = history.state?.crawlerReview;
      if (draft) history.replaceState({ ...history.state, crawlerReview: { ...draft, pending } }, "");
    };
    markPending(true);
    setBusy("starting");
    setError(null);
    try {
      const res = await fetch("/api/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count: customers, // only a request: the database checks it against the plan
          crawlId: crawl.id,
          audience,
          profile: { ...profile, productType: ideaMode ? "idea" : params.get("type") === "store" ? "store" : "website" },
          explore: ideaMode ? { ...explore, enabled: false, reputation: false } : explore,
          credentials: explore.enabled && explore.access === "account" ? credentials : undefined,
          ownsProduct,
          // re-test: the server reuses the earlier test's audience + seed (same customers)
          retestOf: params.get("retest") ?? undefined,
        }),
      });
      const data = await res.json();
      if (res.status >= 500) throw new Error("Could not confirm whether the simulation started.");
      if (!res.ok) {
        launching.current = false;
        markPending(false);
      }
      if (paywallFrom(res.status, data)) {
        setBusy(null); // the plans sheet opens; they can buy and come straight back here
        return;
      }
      if (!res.ok) throw new Error(data.error);
      if (!data.testId) throw new Error("Could not confirm the run number.");
      router.replace(`/run/${data.testId}`);
    } catch (err) {
      setError((err as Error).message);
      setUncertain(launching.current);
      setBusy(null);
    }
  }

  return (
    <div className="study-setup mx-auto max-w-3xl space-y-12">
      <Stepper step={step} canGoTo={(i) => i === 0 || Boolean(crawl)} onGo={setStep} />
      {params.get("retest") && (
        <p role="status" className="card p-4 text-sm">
          <span className="font-medium">Re-test:</span> the same simulated customers as your last test come back, so you can see exactly who changed their
          mind. (Their audience is kept the same; any audience changes here are ignored.)
        </p>
      )}

      {tunnel && step <= 1 && (
        <p role="status" className="card p-4 text-sm">
          <span className="font-medium">Testing your localhost:</span> keep the tunnel command running until we&apos;ve finished reading your site (and while
          the explorer runs, if you turn it on). Then press Ctrl+C to close it.
        </p>
      )}
      {/* ---------- 1. Site ---------- */}
      {step === 0 && ideaMode && busy !== "analyzing" && (
        <IdeaForm idea={idea} onChange={setIdea} ready={ideaReady} error={error} onSubmit={() => void analyze()} />
      )}
      {step === 0 && ideaMode && busy === "analyzing" && (
        <Working
          label={`reading ${idea.name || "your idea"}`}
          title="Reading your idea…"
          lines={["Reading what it is and who it's for", "Spotting what's missing (price, proof)", "Working out the likely customers"]}
        />
      )}
      {step === 0 &&
        !ideaMode &&
        (busy === "analyzing" ? (
          <Working
            label={`reading ${url.replace(/^https?:\/\//, "").replace(/\/$/, "")}`}
            title="Reading your site…"
            lines={[
              "Opening it like a first-time visitor",
              "Finding pricing and signup",
              "Screenshots on a laptop and a phone",
              "Working out what you sell and who it's for",
            ]}
          />
        ) : (
          <section className="space-y-8">
            <Heading n={1} title="What are we testing?" sub="Paste your landing page. We'll open it like a first-time visitor." />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void analyze();
              }}
              className="flex max-w-xl flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="site-url" className="sr-only">
                Your website
              </label>
              <div className="relative flex-1">
                <input
                  id="site-url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="yourstartup.com"
                  className="field h-12"
                  inputMode="url"
                  required
                  autoFocus
                />
              </div>
              <button className="btn btn-primary h-12 px-6">Analyze</button>
            </form>
            <ErrorNote error={error} />
          </section>
        ))}

      {/* ---------- 2. Review ---------- */}
      {step === 1 && crawl && profile && (
        <section className="space-y-8">
          <Heading n={2} title="Is this your product?" sub="Every AI customer reads this. Fix anything that's off." />
          {crawl.mode === "idea" ? (
            <div className="card p-5">
              <p className="t-label">your idea</p>
              <p className="mt-1 text-lg font-medium">{idea.name || crawl.pages[0]?.title}</p>
              <p className="mt-2 whitespace-pre-line text-sm text-muted">{idea.pitch}</p>
              <p className="mt-3 text-xs text-faint">
                Simulated customers judge the idea itself (the problem, the price, the switch), not a design. To change the words,{" "}
                <button type="button" className="underline" onClick={() => setStep(0)}>
                  go back
                </button>{" "}
                and read it again.
              </p>
            </div>
          ) : (
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {(["hero", "pricing", "signup"] as const).map((s) => {
              const p = crawl.pages.find((x) => x.step === s);
              return (
                <figure key={s} className="card overflow-hidden">
                  {p?.screenshots[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.screenshots[0]} alt={`${s} page`} className="aspect-[16/10] w-full border-b border-line object-cover object-top" />
                  ) : (
                    <div className="flex aspect-[16/10] items-center justify-center border-b border-line bg-subtle text-xs text-faint">not found</div>
                  )}
                  <figcaption className="flex items-center justify-between gap-2 p-2 sm:px-4">
                    <span className="truncate text-sm">{s === "hero" ? "Landing" : params.get("type") === "store" ? (s === "pricing" ? "Product page" : "Cart") : s === "pricing" ? "Pricing" : "Signup"}</span>
                    <span className={`pill hidden sm:inline-flex ${p ? "" : "pill-no"}`}>{p ? "found" : "missing"}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
          )}
          <div className="card p-6">
            <p className="t-label">{crawl.pages[0]?.title || (ideaMode ? idea.name : crawl.url)}</p>
            <p className="mt-3 text-xl font-medium">{profile.whatItIs}</p>
            {profile.prices.length > 0 && <p className="mt-2 text-muted">{profile.prices.join(" · ")}</p>}
            <details className="mt-5"><summary>Edit product details</summary>
              <div className="mt-5"><ProfileEditor profile={profile} onChange={setProfile} /></div>
            </details>
          </div>
          <ErrorNote error={error} />
          <Nav onBack={() => setStep(0)} onNext={() => setStep(2)} nextLabel="Looks right" />
        </section>
      )}

      {/* ---------- 3. Audience ---------- */}
      {step === 2 && (
        <section className="space-y-8">
          <Heading n={3} title="Who is it for?" sub="Describe your customers and choose the crowd that best represents them." />
          {profile && <label className="block"><span className="field-label">Audience description</span>
            <textarea className="field" rows={2} maxLength={400} value={profile.whoItsFor} onChange={e => setProfile({ ...profile, whoItsFor: e.target.value })} />
          </label>}
          <details><summary>Choose another crowd</summary>
          <div className="grid gap-2 sm:grid-cols-2">
            {suggested && (
              <PresetCard
                name="AI suggestion"
                hint="Based on what your site says"
                tag="auto"
                active={presetName === "AI suggestion"}
                onClick={() => {
                  setAudience(suggested);
                  setPresetName("AI suggestion");
                }}
              />
            )}
            <MyMindsCards
              presetName={presetName}
              onPick={(name, a) => {
                setAudience(a);
                setPresetName(name);
              }}
            />
            {Object.entries(PRESETS).map(([name, preset]) => (
              <PresetCard
                key={name}
                name={name}
                hint={PRESET_HINT[name] ?? ""}
                tag={`${preset.ageMin}–${preset.ageMax}`}
                active={presetName === name}
                onClick={() => {
                  setAudience(preset);
                  setPresetName(name);
                }}
              />
            ))}
          </div>
          </details>
          <details className="card group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-6 py-4">
              <span className="font-medium">Refine audience</span>
              <span className="flex items-center gap-2 text-sm text-faint">
                <span className="hidden sm:inline">age, budget, mindset, device</span>
                <Chevron />
              </span>
            </summary>
            <div className="border-t border-line p-6">
              <AudiencePicker
                audience={audience}
                onChange={(a) => {
                  setAudience(a);
                  setPresetName("Custom");
                }}
                suggested={suggested}
              />
            </div>
          </details>
          <SaveMind audience={audience} />
          <Nav onBack={() => setStep(1)} onNext={() => setStep(3)} nextLabel="Next" />
        </section>
      )}

      {/* ---------- 4. Launch ---------- */}
      {step === 3 && crawl && profile && (
        <section className="space-y-8">
          <Heading n={4} title="Run your test" sub={ideaMode ? "Simulated customers hear your idea and decide if they'd want it." : "Optional: let an AI explorer actually use your product first."} />
          <dl className="card grid divide-y divide-line sm:grid-cols-2 sm:[&>*:nth-child(odd)]:border-r sm:[&>*:nth-child(odd)]:border-line">
            <Summary label={ideaMode ? "Idea" : "Website"} value={ideaMode ? idea.name || crawl.pages[0]?.title || "Your idea" : crawl.url.replace(/^https?:\/\//, "").replace(/\/$/, "")} />
            <Summary label="Simulated customers" value={`${customers.toLocaleString("en-US")} · ${presetName}`} />
            <Summary label="Learning about" value={profile.focus?.length ? profile.focus.map((f) => FOCUS[f].label).join(" · ") : `Would they ${profile.goal}?`} />
            <Summary label="Audience" value={profile.whoItsFor || presetName} />
            <Summary label="Uses" value={usesLine(plan, customers)} />
          </dl>
          {ideaMode ? (
            <p className="text-sm text-muted">Scope: your written idea (the pitch{idea.price ? ", the price" : ""}{idea.how ? ", how people get it" : ""}). Nothing is opened or built. Nothing runs until you press the button below.</p>
          ) : (
          <p className="text-sm text-muted">
            Scope: the landing page{params.get("type") === "store" ? ", a product page and the cart" : ", pricing and signup if we found them"}, on desktop and phone
            {explore.enabled ? ", plus the AI explorer trying the product" : ""}. Nothing runs until you press the button below.
          </p>
          )}
          {!ideaMode && (
          <div className="card p-6">
            <ExplorePanel
              settings={explore}
              onChange={setExplore}
              credentials={credentials}
              onCredentials={setCredentials}
              ownsProduct={ownsProduct}
              onOwnsProduct={setOwnsProduct}
            />
          </div>
          )}
          <SizePicker plan={plan} value={fitSize(plan, size)} onChange={setSize} />
          <StarterNote plan={plan} />
          <ErrorNote error={error} />
          {uncertain && <p role="alert">Check <a className="underline" href="/tests">My tests</a> for the existing run before starting another.</p>}
          {!plan && <p role="status">Waiting for your allowance. <button className="underline" onClick={() => window.location.reload()}>Reload</button></p>}
          <div className="flex items-center justify-between gap-4 border-t border-line pt-6">
            <button onClick={() => setStep(2)} className="btn btn-text">
              Back
            </button>
            <button onClick={launch} disabled={busy !== null || !plan || uncertain} aria-busy={busy !== null} className="btn btn-primary h-12 px-8">
              {busy === "starting" ? "Starting…" : `Run ${customers} customers`}
              {busy !== "starting" && <Arrow />}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

// "Just an idea": a few short boxes. Only the name and the pitch are required; every extra
// answer (price, how people get it, what they use today) makes the customers' answers sharper.
function IdeaForm({ idea, onChange, ready, error, onSubmit }: { idea: IdeaInput; onChange: (i: IdeaInput) => void; ready: boolean; error: string | null; onSubmit: () => void }) {
  const set = (k: keyof IdeaInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...idea, [k]: e.target.value.slice(0, IDEA_LIMITS[k]) });
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onSubmit();
      }}
    >
      <Heading n={1} title="Describe your idea" sub="Nothing built yet? That's fine. Simulated customers judge the idea itself: the problem, the price and the switch." />
      <div className="card space-y-5 p-6">
        <label className="block">
          <span className="field-label">Name <span className="font-normal text-faint">a working name is fine</span></span>
          <input value={idea.name} onChange={set("name")} className="field mt-2" placeholder="MealMate" autoFocus required />
        </label>
        <label className="block">
          <span className="field-label">What is it, and what problem does it solve?</span>
          <textarea
            value={idea.pitch}
            onChange={set("pitch")}
            rows={4}
            className="field mt-2 h-auto py-3"
            placeholder="An app that plans a week of dinners from what's already in your fridge, so busy parents stop deciding what to cook every night."
            required
          />
          <span className="field-hint">
            {idea.pitch.trim().length < IDEA_MIN_PITCH ? `At least a sentence or two (${IDEA_MIN_PITCH - idea.pitch.trim().length} more characters).` : `${idea.pitch.length} / ${IDEA_LIMITS.pitch}`}
          </span>
        </label>
        <label className="block">
          <span className="field-label">Who is it for? <span className="font-normal text-faint">optional</span></span>
          <input value={idea.who} onChange={set("who")} className="field mt-2" placeholder="Parents with young kids who cook most nights" />
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Price <span className="font-normal text-faint">optional</span></span>
            <input value={idea.price} onChange={set("price")} className="field mt-2" placeholder="$5/month after a 7-day free trial" />
          </label>
          <label className="block">
            <span className="field-label">How would people get it? <span className="font-normal text-faint">optional</span></span>
            <input value={idea.how} onChange={set("how")} className="field mt-2" placeholder="Download from the App Store" />
          </label>
        </div>
        <label className="block">
          <span className="field-label">What do people do today instead? <span className="font-normal text-faint">optional</span></span>
          <input value={idea.alternatives} onChange={set("alternatives")} className="field mt-2" placeholder="Google recipes, meal kits, or order takeout" />
        </label>
      </div>
      <ErrorNote error={error} />
      <div className="flex justify-end">
        <button type="submit" disabled={!ready} className="btn btn-primary h-12 px-8">
          Read my idea
          <Arrow />
        </button>
      </div>
      <p className="text-xs text-faint">Honest limit: people liking an idea is a weaker signal than people using a real page. Treat the result as direction, then test the real thing.</p>
    </form>
  );
}
