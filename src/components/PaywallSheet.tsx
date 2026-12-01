"use client";
// THE PLANS SHEET: opens in place (a native <dialog>, so Escape closes it and focus stays inside)
// whenever someone hits something that needs a plan. See src/lib/paywall.ts for the reasons.
// Layout v3 (2026-12-01, founder sent ChatGPT's plan page): centered title, Monthly / Pay once switch,
// two big cards (Starter + a highlighted card with a 5K / 15K / 40K picker = Growth / Pro / Agency),
// button above the price, a short icon list of benefits. Few words on purpose.
// After paying, Stripe brings them BACK to the same page (the `back` address), not the dashboard.
// People who already pay see Current plan / Upgrade / Downgrade (switching, never a 2nd subscription).
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BuyButton from "@/components/BuyButton";
import SwitchPlanButton from "@/components/SwitchPlanButton";
import { PACKS, PLANS, type PackId, type Plan, type PaidPlanId } from "@/lib/plans";
import { PAYWALL_COPY, PAYWALL_EVENT, type PaywallReason } from "@/lib/paywall";
import type { PlanData } from "@/lib/dashboard";

const n = (x: number) => x.toLocaleString("en-US");
const short = (x: number) => (x >= 1000 ? `${x / 1000}K` : String(x));
const plan = (id: string) => PLANS.find((p) => p.id === id)!;
// the highlighted card's size picker (like ChatGPT's Pro 100 / 200 / 500)
const BIG = [plan("growth"), plan("pro"), plan("agency")];
type BigId = "growth" | "pro" | "agency";

// one small line icon per benefit, picked from the words (no emoji)
const ICONS: [RegExp, string][] = [
  [/crawler|customer/i, "M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 19v-1a3 3 0 0 0-2-2.8M17 5.2a3 3 0 0 1 0 5.6"],
  [/\bads?\b|video|creator/i, "M4 6h12v12H4zM16 10l4-2v8l-4-2"],
  [/priority|fast/i, "M13 3L5 14h6l-1 7 8-11h-6z"],
  [/history|expire|never/i, "M12 7v5l3 2M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9z"],
  [/website|store|app/i, "M3 5h18v14H3zM3 9h18"],
  [/report|fix|objection|analysis|intent|feedback|friction/i, "M5 19V9M12 19V5M19 19v-7"],
];
const iconFor = (t: string) => ICONS.find(([re]) => re.test(t))?.[1] ?? "M5 12.5l4.5 4.5L19 7.5";
function Ico({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
      <path d={d} />
    </svg>
  );
}
// a plan's benefits: its Crawlers first, then the features that work TODAY (no "Soon" items here)
const perks = (p: Plan) => [`${n(p.customers)} Crawlers a month`, ...p.features.map((f) => f.text)].slice(0, 6);

export default function PaywallSheet({ payments }: { payments: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<PaywallReason | null>(null);
  const [me, setMe] = useState<PlanData | null>(null);
  const [view, setView] = useState<"monthly" | "once">("monthly");
  const [big, setBig] = useState<BigId>("growth");
  const [once, setOnce] = useState<PackId>("test100");
  const [back, setBack] = useState("/dashboard");

  useEffect(() => {
    function onOpen(e: Event) {
      const r = (e as CustomEvent<{ reason: PaywallReason }>).detail?.reason;
      if (!r) return;
      setReason(r);
      setView(r === "limit" ? "once" : "monthly");
      setBack(window.location.pathname + window.location.search + (r === "locked" ? "" : window.location.hash));
      ref.current?.showModal();
      fetch("/api/plan")
        .then((res) => (res.ok ? res.json() : null))
        .then((d) => d && !d.error && setMe(d))
        .catch(() => null);
    }
    window.addEventListener(PAYWALL_EVENT, onOpen);
    return () => window.removeEventListener(PAYWALL_EVENT, onOpen);
  }, []);

  const close = () => ref.current?.close();
  const copy = reason ? PAYWALL_COPY[reason] : null;
  const sub = me?.subscription && ["active", "trialing", "past_due"].includes(me.subscription.status) ? me.subscription : null;
  const current = PLANS.find((p) => p.id === sub?.plan && p.priceUsd > 0) ?? null;
  // someone already on Growth+ sees their tier (or the next one up) in the picker first
  useEffect(() => {
    if (current && current.id !== "starter" && current.id !== "free") setBig(current.id as BigId);
  }, [current]);
  const bigPlan = plan(big);
  const starter = plan("starter");
  const onceP = PACKS.find((p) => p.id === once) ?? PACKS[0];

  // the main button of a card
  function action(p: Plan, hot: boolean) {
    const cls = "btn h-12 w-full rounded-full";
    if (current?.id === p.id) return <span className={`${cls} btn-secondary cursor-default opacity-70`}>Your current plan</span>;
    if (!payments) return <span className={`${cls} btn-secondary cursor-default opacity-60`}>Get {p.name}</span>; // no Stripe keys (local dev)
    if (current) return <SwitchPlanButton planId={p.id} planName={p.name} price={p.priceUsd} upgrade={p.priceUsd > current.priceUsd} />;
    return <BuyButton planId={p.id as PaidPlanId} label={`Get ${p.name}`} primary={hot} back={back} className="w-full" />;
  }

  function Card({ p, hot }: { p: Plan; hot: boolean }) {
    const muted = reason === "no_ads" && !p.ads;
    return (
      <section className={`ps2-card ${hot ? "ps2-hot" : ""} ${muted ? "ps-muted" : ""}`} aria-labelledby={`ps-${hot ? "big" : p.id}`}>
        <div className="flex min-h-10 items-center justify-between gap-3">
          <h3 id={`ps-${hot ? "big" : p.id}`} className="text-lg font-semibold">
            {p.name}
          </h3>
          {hot && (
            <div className="ps2-seg" role="radiogroup" aria-label="Crawlers per month">
              {BIG.map((b) => (
                <button key={b.id} type="button" role="radio" aria-checked={big === b.id} onClick={() => setBig(b.id as BigId)}>
                  {short(b.customers)}
                </button>
              ))}
            </div>
          )}
        </div>
        <p className="mt-5 text-2xl font-semibold tracking-tight sm:text-[1.7rem]">{p.title}</p>
        <p className="ps-sub mt-1.5">{p.note}</p>
        <div className="mt-6">{action(p, hot)}</div>
        <p className="mt-6 flex items-start gap-1">
          <span className="ps-sub mt-1 text-base">$</span>
          <span className="text-4xl font-medium tracking-tight">{p.priceUsd}</span>
          <span className="ps-sub ml-1 self-end pb-1">/ month</span>
        </p>
        <ul className="mt-6 space-y-3.5">
          {perks(p).map((t) => (
            <li key={t} className="flex items-center gap-3.5">
              <Ico d={iconFor(t)} />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <dialog
      ref={ref}
      className="paysheet paysheet2"
      aria-labelledby="paysheet-title"
      onClick={(e) => {
        if (e.target === ref.current) close(); // a click on the dim backdrop closes it
      }}
      onClose={() => setReason(null)}
    >
      {copy && (
        <div className="paysheet-body">
          <button type="button" onClick={close} className="paysheet-x ps2-x" aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          {/* 2026-12-01 (founder sent ChatGPT's "Upgrade your plan"): fewer words, just plans + benefits */}
          <h2 id="paysheet-title" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
            {copy.title}
          </h2>
          <div className="mt-6 flex justify-center">
            <div className="ps2-seg ps2-seg-lg" role="radiogroup" aria-label="How you pay">
              <button type="button" role="radio" aria-checked={view === "monthly"} onClick={() => setView("monthly")}>
                Monthly
              </button>
              <button type="button" role="radio" aria-checked={view === "once"} onClick={() => setView("once")}>
                Pay once
              </button>
            </div>
          </div>

          {view === "monthly" ? (
            <div className="mx-auto mt-8 grid max-w-4xl gap-4 md:grid-cols-2">
              <Card p={starter} hot={false} />
              <Card p={bigPlan} hot />
            </div>
          ) : (
            <div className="mx-auto mt-8 max-w-md">
              <section className="ps2-card ps2-hot" aria-labelledby="ps-once">
                <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
                  <h3 id="ps-once" className="text-lg font-semibold">
                    One analysis
                  </h3>
                  <div className="ps2-seg" role="radiogroup" aria-label="Simulated customers">
                    {PACKS.map((pk) => (
                      <button key={pk.id} type="button" role="radio" aria-checked={once === pk.id} onClick={() => setOnce(pk.id)}>
                        {short(pk.crawlers)}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="mt-5 text-2xl font-semibold tracking-tight sm:text-[1.7rem]">No subscription</p>
                <p className="ps-sub mt-1.5">{n(onceP.crawlers)} simulated customers, one time.</p>
                <div className="mt-6">
                  {payments ? (
                    <BuyButton packId={onceP.id} label={`Pay $${onceP.priceUsd} once`} primary back={back} />
                  ) : (
                    <span className="btn btn-secondary h-12 w-full cursor-default rounded-full opacity-60">Pay ${onceP.priceUsd} once</span>
                  )}
                </div>
                <p className="mt-6 flex items-start gap-1">
                  <span className="ps-sub mt-1 text-base">$</span>
                  <span className="text-4xl font-medium tracking-tight">{onceP.priceUsd}</span>
                  <span className="ps-sub ml-1 self-end pb-1">one time</span>
                </p>
                <ul className="mt-6 space-y-3.5">
                  {["Full report and fixes", reason === "locked" ? "Unlocks this report too" : "Website, store and app tests", "Never expires", "Refunded if the test fails"].map((t) => (
                    <li key={t} className="flex items-center gap-3.5">
                      <Ico d={iconFor(t)} />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}

          <p className="ps-sub mt-6 text-center text-xs">
            {view === "monthly" ? "Renews monthly. Cancel any time. " : ""}
            <Link href="/pricing" className="underline underline-offset-2" onClick={close}>
              Compare all plans
            </Link>
          </p>
        </div>
      )}
    </dialog>
  );
}
