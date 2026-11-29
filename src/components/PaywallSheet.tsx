"use client";
// THE PLANS SHEET: opens in place (a native <dialog>, so Escape closes it and focus stays inside)
// whenever someone hits something that needs a plan. See src/lib/paywall.ts for the reasons.
// After paying, Stripe brings them BACK to the same page (the `back` address), not the dashboard.
// People who already pay see "Upgrade" (switches their plan, no second subscription).
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BuyButton from "@/components/BuyButton";
import SwitchPlanButton from "@/components/SwitchPlanButton";
import { PACKS, PLANS, type PackId, type PaidPlanId } from "@/lib/plans";
import { PAYWALL_COPY, PAYWALL_EVENT, type PaywallReason } from "@/lib/paywall";
import type { PlanData } from "@/lib/dashboard";

const n = (x: number) => x.toLocaleString("en-US");

export default function PaywallSheet({ payments }: { payments: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<PaywallReason | null>(null);
  const [plan, setPlan] = useState<PlanData | null>(null);
  const [pack, setPack] = useState<PackId>("test100");
  const [back, setBack] = useState("/dashboard");

  useEffect(() => {
    function onOpen(e: Event) {
      const r = (e as CustomEvent<{ reason: PaywallReason }>).detail?.reason;
      if (!r) return;
      setReason(r);
      setBack(window.location.pathname + window.location.search + (r === "locked" ? "" : window.location.hash));
      ref.current?.showModal();
      fetch("/api/plan")
        .then((res) => (res.ok ? res.json() : null))
        .then((d) => d && !d.error && setPlan(d))
        .catch(() => null);
    }
    window.addEventListener(PAYWALL_EVENT, onOpen);
    return () => window.removeEventListener(PAYWALL_EVENT, onOpen);
  }, []);

  const close = () => ref.current?.close();
  const copy = reason ? PAYWALL_COPY[reason] : null;
  const sub = plan?.subscription && ["active", "trialing", "past_due"].includes(plan.subscription.status) ? plan.subscription : null;
  const current = PLANS.find((p) => p.id === sub?.plan);
  const ads = reason === "no_ads";
  // ads need Growth+, everything else starts on Starter. Show two plans, the first one recommended.
  const shown = PLANS.filter((p) => p.priceUsd > 0 && (ads ? p.ads : true) && (!current || p.priceUsd > current.priceUsd)).slice(0, 2);
  const chosen = PACKS.find((p) => p.id === pack) ?? PACKS[0];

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
              <p className="t-label">{copy.label}</p>
              <h2 id="paysheet-title" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {copy.title}
              </h2>
            </div>
            <button type="button" onClick={close} className="paysheet-x" aria-label="Close">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <p className="mt-2 text-sm text-muted">{copy.line}</p>

          {!payments ? (
            <div className="mt-6 rounded-2xl border border-line p-5">
              <p className="font-semibold">Payments open on launch day.</p>
              <p className="mt-1 text-sm text-muted">You&apos;ll be able to pick a plan or pay for one analysis right here. Until then, have a look at what each plan includes.</p>
              <Link href="/pricing" className="btn btn-primary mt-4 h-11 px-5" onClick={close}>
                See plans
              </Link>
            </div>
          ) : (
            <>
              {/* monthly plans */}
              {shown.length > 0 && (
                <div className={`mt-6 grid gap-3 ${shown.length > 1 ? "sm:grid-cols-2" : ""}`}>
                  {shown.map((p, k) => (
                    <section key={p.id} className={`paysheet-card ${k === 0 ? "is-rec" : ""}`} aria-labelledby={`ps-${p.id}`}>
                      <div className="flex items-baseline justify-between gap-2">
                        <p id={`ps-${p.id}`} className="font-semibold">
                          {p.name}
                        </p>
                        {k === 0 && <span className="paysheet-tag">{current ? "Next step up" : "Recommended"}</span>}
                      </div>
                      <p className="mt-2 flex items-baseline gap-1">
                        <span className="text-3xl font-bold tracking-tight">${p.priceUsd}</span>
                        <span className="text-sm text-muted">/ month</span>
                      </p>
                      <ul className="mt-3 space-y-1.5 text-sm text-muted">
                        <li>{n(p.customers)} Crawlers every month</li>
                        <li>{p.ads ? "Websites, apps, ideas and ads" : "Websites, apps and ideas"}</li>
                        <li>Full reports, fixes and re-tests</li>
                      </ul>
                      <div className="mt-4">
                        {current ? (
                          <SwitchPlanButton planId={p.id} planName={p.name} price={p.priceUsd} upgrade />
                        ) : (
                          <BuyButton planId={p.id as PaidPlanId} label={`Get ${p.name}`} primary={k === 0} back={back} />
                        )}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {/* pay once (not for ad tests: one-time analyses don't include Ad Analysis) */}
              {!ads && (
                <section className="paysheet-card mt-3" aria-labelledby="ps-once">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p id="ps-once" className="font-semibold">
                        Or pay once for one analysis
                      </p>
                      <p className="mt-1 text-sm text-muted">No subscription. The Crawlers never expire{reason === "locked" ? ", and it unlocks this report too" : ""}.</p>
                      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="How many customers">
                        {PACKS.map((p) => (
                          <button key={p.id} type="button" className="chip" aria-pressed={pack === p.id} onClick={() => setPack(p.id)}>
                            {n(p.crawlers)} · ${p.priceUsd}
                          </button>
                        ))}
                      </div>
                    </div>
                    <BuyButton packId={chosen.id} label={`Pay $${chosen.priceUsd}`} back={back} className="sm:w-40" />
                  </div>
                </section>
              )}
            </>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
            <Link href="/pricing" className="underline underline-offset-4" onClick={close}>
              Compare all plans
            </Link>
            <button type="button" onClick={close} className="btn btn-ghost h-11 px-4 text-sm">
              Not now
            </button>
          </div>
          {payments && (
            <p className="mt-3 text-xs text-faint">
              Monthly plans renew until you cancel (cancel any time from your dashboard). Card details are typed on Stripe&apos;s secure page. Simulated customers show
              buying intent, not real sales.
            </p>
          )}
        </div>
      )}
    </dialog>
  );
}
