"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { AUTH_ENABLED } from "@/lib/supabase/config";
import { firstTouch } from "@/lib/insights";
import { CATEGORIES, type Category } from "@/lib/category";
import { FOCUS, type FocusId } from "@/lib/productTypes";
import { STARTER_CUSTOMERS } from "@/lib/plans";
import GitHubImport from "@/components/GitHubImport";
import LocalHelp, { isLocalAddress } from "@/components/LocalHelp";

type Kind = "website" | "app" | "store" | "idea" | "video";
type Check = { ok: true; url: string; host: string; title?: string; category: Category; note?: string } | { ok: false; problem: string };

export default function Onboarding({ startUrl, startKind = "website", mind, preset, firstTime = false }: { startUrl: string; startKind?: Kind; mind?: string; preset?: string; firstTime?: boolean; choose?: boolean }) {
  const router = useRouter();
  const noSite = startKind === "app" || startKind === "idea" || startKind === "video";
  const [kind, setKind] = useState<Kind>(noSite || startKind === "store" ? startKind : "website");
  const [url, setUrl] = useState(startUrl);
  const [check, setCheck] = useState<Check | null>(null);
  const [checking, setChecking] = useState(false);
  const [category, setCategory] = useState<Category>(startKind === "store" ? "ecommerce" : "other");
  const [focus, setFocus] = useState<FocusId[]>(["buy"]);
  const [what, setWhat] = useState("");
  const [whoText, setWhoText] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const audience = whoText.trim();
  const site = kind === "website" || kind === "store";
  const autoChecked = useRef(false);
  const [local, setLocal] = useState(isLocalAddress(startUrl)); // show the localhost helper

  async function runCheck(target = url) {
    if (target.trim().length < 4) {
      setCheck({ ok: false, problem: "Enter a website address, for example example.com." });
      return;
    }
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

      }
    } catch {
      setCheck({ ok: false, problem: "We couldn't check that address right now. You can still continue." });
    } finally {
      setChecking(false);
    }
  }
  // Came from the home page with a URL? Check it straight away.
  useEffect(() => {
    let saved = window.history.state?.crawlerSetup;
    try {
      const cached = JSON.parse(sessionStorage.getItem("crawler-setup-back") || "null");
      if (cached?.anchor === location.hash) saved = cached.draft;
    } catch { /* Browser storage is optional. */ }
    if (saved) {
      setKind(saved.kind); setUrl(saved.url); setCategory(saved.category);
      setCheck(saved.check); setWhat(saved.what); setWhoText(saved.whoText); setFocus(saved.focus);
      return;
    }
    if (startUrl && !autoChecked.current) {
      autoChecked.current = true;
      void runCheck(startUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "couldn't reach" is allowed through: the real test uses a full browser, which gets into more sites.
  const unreachable = check && !check.ok && /reach|check that address/.test(check.problem);
  const canNext = !site || Boolean(check?.ok) || Boolean(unreachable);

  async function finish() {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    const engine = site ? CATEGORIES[category].engine : kind;
    const testKind: Kind = engine === "app" && site ? "app" : site ? (engine as Kind) : kind;
    const finalUrl = check?.ok ? check.url : url.trim();
    const answers = { kind: testKind, url: site ? finalUrl : "", what, when: "", who: audience, category: site ? category : undefined, focus };
    const signup = firstTime ? { ...firstTouch(), kind: testKind } : null;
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
    const draft = { kind, url, category, check, what, whoText, focus };
    const anchor = `#setup-${crypto.randomUUID()}`;
    try {
      sessionStorage.setItem("crawler-setup-back", JSON.stringify({ anchor, draft }));
    } catch { /* The current history entry can still retain the answers. */ }
    history.replaceState({ ...history.state, crawlerSetup: draft }, "", anchor);
    router.push(`/app?${params}`); // signed out → sign-up first, then the test starts
  }

  const toggleFocus = (id: FocusId) => setFocus((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  return (
    <section className="rehearsal-setup study-setup" aria-labelledby="setup-title">
      <p className="orbital-label">New simulation</p>
      <h1 className="t-h1 mt-4" id="setup-title">What are you testing?</h1>
      <form className="mt-7 space-y-5" onSubmit={(event) => {
        event.preventDefault();
        if (checking || busy) return;
        if (canNext) void finish().catch(() => {
          submitting.current = false;
          setBusy(false);
          setCheck({ ok: false, problem: "Couldn’t save setup. Check your connection and try again." });
        });
        else void runCheck();
      }}>
        {site ? <>
          <label htmlFor="ob-url" className="field-label">Website address</label>
          <input id="ob-url" className="field" value={url} placeholder="example.com" inputMode="url" autoComplete="url"
            readOnly={checking || busy} aria-invalid={Boolean(check && !check.ok)} aria-describedby="ob-url-status"
            onChange={(event) => { setUrl(event.target.value); setCheck(null); }} />
          <div id="ob-url-status" aria-live="polite">
            {checking && <p>Checking the address…</p>}
            {check && !check.ok && <p role="alert">{check.problem}</p>}
            {check?.ok && <div className="space-y-3">
              <p className="font-semibold">{check.title || check.host}</p>
              {check.note && <p>{check.note}</p>}
              <label className="block">Test type
                <select className="field mt-2" value={category} onChange={e => setCategory(e.target.value as Category)}>
                  {Object.entries(CATEGORIES).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
                </select>
              </label>
            </div>}
          </div>
        </> : <p>{kind === "idea" ? "Describe your idea and its price on the next screen." : kind === "app" ? "Next, add screenshots of your app in the order customers see them." : "Next, upload your video or ad."}</p>}
        <details><summary>Optional test details</summary>
          <label className="field-label mt-4">Audience description<input className="field mt-2" value={whoText} maxLength={200} onChange={e => setWhoText(e.target.value)} /></label>
          <label className="field-label mt-4">Product description<input className="field mt-2" value={what} maxLength={200} onChange={e => setWhat(e.target.value)} /></label>
          <fieldset className="mt-4"><legend>What do you want to learn?</legend>
            {Object.entries(FOCUS).map(([id, item]) => <label key={id} className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={focus.includes(id as FocusId)} onChange={() => toggleFocus(id as FocusId)} />{item.label}</label>)}
          </fieldset>
        </details>
        <button className="orbital-primary" disabled={checking || busy}>{busy ? "Opening…" : unreachable ? "Continue with a browser check" : "Continue"} →</button>
        <p className="text-sm text-muted">First test · {STARTER_CUSTOMERS} simulated customers free. Review the details before you run it.</p>
      </form>
      <div className="mt-8 border-t border-line pt-5">
        <label className="field-label">Other testing options
          <select className="field mt-2" disabled={checking || busy} value={site ? "website" : kind} onChange={e => setKind(e.target.value as Kind)}>
            <option value="website">Website or store</option><option value="app">Mobile app screenshots</option><option value="idea">Business idea</option><option value="video">Video or ad</option>
          </select>
        </label>
        {site && <div className="mt-4 space-y-3">
          <button className="orbital-text-control" aria-expanded={local} onClick={() => setLocal(!local)}>Testing a local site?</button>
          {local && <LocalHelp typed={url} onUse={value => {setUrl(value); setLocal(false); void runCheck(value);}} />}
          <GitHubImport onPick={(live, _repo, description) => { setWhat(description || ""); setUrl(live); void runCheck(live); }} />
        </div>}
      </div>
    </section>
  );
}
