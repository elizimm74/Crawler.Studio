"use client";
// THE PLANS SHEET: opens in place (a native <dialog>, so Escape closes it and focus stays inside)
// whenever someone hits something that needs a plan. See src/lib/paywall.ts for the reasons.
// Layout (2026-11-29, founder, from a reference screenshot): ALL plans side by side, the biggest one
// highlighted with a Crawler-amount picker (15K = Pro, 40K = Agency), then "Need more Crawlers?"
// opens a second view with pay-once analyses. No orange (founder's rule): the highlight is deep moss.
// After paying, Stripe brings them BACK to the same page (the `back` address), not the dashboard.
// People who already pay see Current plan / Upgrade / Downgrade (switching, never a 2nd subscription).
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BuyButton from "@/components/BuyButton";
import SwitchPlanButton from "@/components/SwitchPlanButton";
import ManageBilling from "@/components/ManageBilling";
import { PACKS, PLANS, type PackId, type Plan, type PaidPlanId } from "@/lib/plans";
import { PAYWALL_COPY, PAYWALL_EVENT, type PaywallReason } from "@/lib/paywall";
import type { PlanData } from "@/lib/dashboard";

const n = (x: number) => x.toLocaleString("en-US");
const short = (x: number) => (x >= 1000 ? `${x / 1000}K` : String(x));
const plan = (id: string) => PLANS.find((p) => p.id === id)!;
const BIG = [plan("pro"), plan("agency")]; // the highlighted card's Crawler picker

function Check({ soon }: { soon?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={`mt-0.5 shrink-0 ${soon ? "opacity-40" : ""}`} aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export default function PaywallSheet({ payments }: { payments: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<PaywallReason | null>(null);
  const [me, setMe] = useState<PlanData | null>(null);
  const [view, setView] = useState<"plans" | "credits">("plans");
  const [big, setBig] = useState<"pro" | "agency">("pro");
  const [once, setOnce] = useState<PackId>("test100"); // the one-time analysis picked in the panel
  const [back, setBack] = useState("/dashboard");

  useEffect(() => {
    function onOpen(e: Event) {
      const r = (e as CustomEvent<{ reason: PaywallReason }>).detail?.reason;
      if (!r) return;
      setReason(r);
      setView("plans");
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

  // each new view starts at the top of the sheet
  useEffect(() => {
    ref.current?.scrollTo({ top: 0 });
  }, [view]);

  const close = () => ref.current?.close();
  const copy = reason ? PAYWALL_COPY[reason] : null;
  const sub = me?.subscription && ["active", "trialing", "past_due"].includes(me.subscription.status) ? me.subscription : null;
  const current = PLANS.find((p) => p.id === sub?.plan && p.priceUsd > 0) ?? null;
  const bigPlan = plan(big);
  const onceP = PACKS.find((p) => p.id === once) ?? PACKS[0];
  const cards: Plan[] = [plan("free"), plan("starter"), plan("growth"), bigPlan];

  // the button at the bottom of each card
  function action(p: Plan, hot: boolean) {
    const cls = `btn h-12 w-full rounded-full ${hot ? "ps-white" : ""}`;
    if (p.priceUsd === 0) {
      if (!current) return <span className={`${cls} btn-secondary cursor-default opacity-70`}>Current plan</span>;
      return <ManageBilling className={`${cls} btn-secondary`} label="Downgrade" />;
    }
    if (current?.id === p.id) return <span className={`${cls} btn-secondary cursor-default opacity-70`}>Current plan</span>;
    if (!payments) return <span className={`${cls} btn-secondary cursor-default opacity-70`}>Coming soon</span>;
    if (current) return <SwitchPlanButton planId={p.id} planName={p.name} price={p.priceUsd} upgrade={p.priceUsd > current.priceUsd} />;
    return <BuyButton planId={p.id as PaidPlanId} label="Upgrade" primary={!hot} back={back} className="w-full" />;
  }

  return (
    <dialog
      ref={ref}
      className="paysheet"
      aria-labelledby="paysheet-title"
      onClick={(e) => {
        if (e.target === ref.current) close(); // a click on the dim backdrop closes it
      }}
      onClose={() => setReason(null)}
    >
      {copy && (
        <div className="paysheet-body">
          <div className="flex items-start justify-between gap-4">
            <div>
              {view === "credits" ? (
                <button type="button" onClick={() => setView("plans")} className="btn btn-text -ml-3 h-10 text-sm">
                  ← All plans
                </button>
              ) : (
                <p className="t-label">{copy.label}</p>
              )}
              <h2 id="paysheet-title" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {view === "credits" ? "Need more Crawlers?" : copy.title}
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-muted">
                {view === "credits"
                  ? "Pay once for one analysis. No subscription, the Crawlers never expire, and they're used after your monthly ones. Ad Analysis needs Growth or higher."
                  : copy.line}
              </p>
            </div>
            <button type="button" onClick={close} className="paysheet-x" aria-label="Close">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          {view === "plans" ? (
            <>
              <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((p) => {
                  const hot = p.id === bigPlan.id;
                  const muted = reason === "no_ads" && p.priceUsd > 0 && !p.ads;
                  const feats = (p.priceUsd === 0 ? p.features.slice(1, 4) : p.features.slice(0, 5)) as Plan["features"];
                  return (
                    <section key={hot ? "big" : p.id} className={`ps-card ${hot ? "ps-hot" : ""} ${muted ? "ps-muted" : ""}`} aria-labelledby={`ps-${p.id}`}>
                      <h3 id={`ps-${p.id}`} className="text-2xl font-bold tracking-tight">
                        {p.name}
                      </h3>
                      <p className="ps-sub mt-1 text-sm">{p.title}.</p>
                      <p className="mt-4 flex items-baseline gap-0.5">
                        <span className="text-4xl font-bold tracking-tight">${p.priceUsd}</span>
                        <span className="ps-sub text-base">{p.priceUsd ? "/mo" : ""}</span>
                      </p>

                      {hot ? (
                        <>
                          <p className="ps-sub mt-5 text-[11px] font-semibold uppercase tracking-[0.12em]">Crawlers</p>
                          <div className="ps-seg mt-2" role="radiogroup" aria-label="Crawlers per month">
                            {BIG.map((b) => (
                              <button key={b.id} type="button" role="radio" aria-checked={big === b.id} onClick={() => setBig(b.id as "pro" | "agency")}>
                                {short(b.customers)}
                              </button>
                            ))}
                          </div>
                        </>
                      ) : (
                        <p className="ps-sub mt-5 text-[11px] font-semibold uppercase tracking-[0.12em]">{p.priceUsd ? "Includes" : "Try it"}</p>
                      )}

                      <ul className="mt-3 space-y-2 text-sm">
                        <li className="flex gap-2">
                          <Check />
                          <span>
                            <b>{n(p.customers)} Crawlers</b> {p.priceUsd ? "/ month" : "once"}
                          </span>
                        </li>
                        {p.includes && (
                          <li className="flex gap-2">
                            <Check />
                            <span>{p.includes.replace(", plus:", "")}</span>
                          </li>
                        )}
                        {feats.map((f) => (
                          <li key={f.text} className="flex gap-2">
                            <Check soon={f.soon} />
                            <span className={f.soon ? "opacity-60" : ""}>
                              {f.text}
                              {f.soon && <span className="ps-soon">Soon</span>}
                            </span>
                          </li>
                        ))}
                        {p.missing && <li className="ps-sub pl-6 text-xs">{p.missing}</li>}
                      </ul>
                      <div className="mt-auto pt-6">{action(p, hot)}</div>
                    </section>
                  );
                })}
              </div>

              {/* ONE-TIME: just pay for one analysis (founder: "emphasize the one-time fees too") */}
              {reason !== "no_ads" && (
                <section className="ps-once mt-3" aria-labelledby="ps-once-title">
                  <div className="min-w-0">
                    <p className="ps-once-tag">No subscription</p>
                    <h3 id="ps-once-title" className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
                      Just need one analysis? Pay once.
                    </h3>
                    <p className="ps-sub mt-1 text-sm">
                      One test, one payment. The Crawlers never expire{reason === "locked" ? ", and it unlocks this report too" : ""}. Doesn&apos;t include ad tests or monthly Crawlers.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="How many simulated customers">
                      {PACKS.map((pk) => (
                        <button key={pk.id} type="button" className="chip h-11 px-4" aria-pressed={once === pk.id} onClick={() => setOnce(pk.id)}>
                          {n(pk.crawlers)} customers · <b className="ml-1">${pk.priceUsd}</b>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="ps-once-buy">
                    <p className="text-4xl font-bold tracking-tight">
                      ${onceP.priceUsd}
                      <span className="ps-sub ml-1 text-base font-medium">one time</span>
                    </p>
                    <div className="mt-3">
                      {payments ? (
                        <BuyButton packId={onceP.id} label={`Pay $${onceP.priceUsd} once`} primary back={back} />
                      ) : (
                        <span className="btn btn-secondary h-12 w-full cursor-default rounded-full opacity-70">Coming soon</span>
                      )}
                    </div>
                    <button type="button" onClick={() => setView("credits")} className="mt-2 text-xs underline underline-offset-2">
                      Compare one-time options
                    </button>
                  </div>
                </section>
              )}
            </>
          ) : (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {PACKS.map((pk, k) => (
                <section key={pk.id} className={`ps-card ${k === 1 ? "ps-pick" : ""}`} aria-labelledby={`pk-${pk.id}`}>
                  <h3 id={`pk-${pk.id}`} className="text-2xl font-bold tracking-tight">
                    {n(pk.crawlers)} Crawlers
                  </h3>
                  <p className="ps-sub mt-1 text-sm">One analysis, up to {n(pk.crawlers)} simulated customers.</p>
                  <p className="mt-4 text-4xl font-bold tracking-tight">${pk.priceUsd}</p>
                  <p className="ps-sub mt-1 text-xs">${((pk.priceUsd / pk.crawlers) * 100).toFixed(2)} per 100 · one time</p>
                  <ul className="mt-5 space-y-2 text-sm">
                    <li className="flex gap-2">
                      <Check /> Never expire
                    </li>
                    <li className="flex gap-2">
                      <Check /> Full report and fixes
                    </li>
                    <li className="flex gap-2">
                      <Check /> {reason === "locked" ? "Unlocks this report too" : "Refunded if the test fails"}
                    </li>
                  </ul>
                  <div className="mt-auto pt-6">
                    {payments ? (
                      <BuyButton packId={pk.id} label={`Pay $${pk.priceUsd}`} primary={k === 1} back={back} />
                    ) : (
                      <span className="btn btn-secondary h-12 w-full cursor-default rounded-full opacity-70">Coming soon</span>
                    )}
                  </div>
                </section>
              ))}
            </div>
          )}

          <p className="mt-6 text-center text-xs text-muted">
            Monthly plans renew until you cancel, and Crawlers reset each month from your first payment. Card details are typed on Stripe&apos;s secure page.
            Simulated customers show buying intent, not real sales. Need a custom plan?{" "}
            <Link href="/pricing#custom" className="underline underline-offset-2" onClick={close}>
              Contact us
            </Link>{" "}
            ·{" "}
            <Link href="/pricing" className="underline underline-offset-2" onClick={close}>
              Compare everything
            </Link>
          </p>
        </div>
      )}
    </dialog>
  );
}
