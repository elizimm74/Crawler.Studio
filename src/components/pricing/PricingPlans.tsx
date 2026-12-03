"use client";
// FOUR CARDS (founder, 2026-12-01: "max 4 plans, a little nav bar on Agency for the higher plans"):
// Free trial · Starter · Growth · and ONE "scale" card with a small tab bar: Pro / Agency / Enterprise.
// Agency is picked by default; the tabs just swap what that one card shows (same buttons, same prices).
// MONTHLY only (annual billing was removed 2026-11-26).
// Every number comes from src/lib/plans.ts. Features that aren't built yet carry a "Soon" tag, so
// nobody pays for something that doesn't exist yet.
// The buttons: free -> start a test; paid -> Stripe Checkout (BuyButton), or for people who already
// pay: switch plan / manage billing. Without Stripe keys, paid buttons say "Coming soon".
import Link from "next/link";
import BuyButton from "@/components/BuyButton";
import SwitchPlanButton from "@/components/SwitchPlanButton";
import ManageBilling from "@/components/ManageBilling";
import { useState } from "react";
import { ENTERPRISE, PLANS, PROMO_MONTHS, discounted, per100Label, type PaidPlanId, type Plan } from "@/lib/plans";

type Props = {
  signedIn: boolean; // signed in, or accounts are switched off (local dev)
  payments: boolean; // Stripe keys are set
  current: string | null; // their live plan id, if they pay
  offerPercent: number; // the launch discount THIS visitor would get on a monthly plan (0 = none)
};

const n = (x: number) => x.toLocaleString("en-US");
// the higher plans live behind the tab bar on the 4th card
const SCALE_IDS = ["pro", "agency"];
type ScaleTab = "pro" | "agency" | "enterprise";
const SCALE_TABS: { id: ScaleTab; label: string }[] = [
  { id: "pro", label: "Pro" },
  { id: "agency", label: "Agency" },
  { id: "enterprise", label: "Enterprise" },
];

export default function PricingPlans(props: Props) {
  const { current } = props;
  // someone already on Pro sees Pro first; everyone else sees Agency
  const [tab, setTab] = useState<ScaleTab>(current === "pro" ? "pro" : "agency");
  const main = PLANS.filter((p) => !SCALE_IDS.includes(p.id));
  const scale = PLANS.find((p) => p.id === tab);

  return (
    <div>
      <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {main.map((p) => (
          <PlanCard key={p.id} p={p} {...props} />
        ))}
        <PlanCard key="scale" p={scale ?? null} {...props}>
          {/* the little nav bar: switch between the higher-volume plans */}
          <div className="tier-seg mb-5" role="radiogroup" aria-label="Higher-volume plans">
            {SCALE_TABS.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={tab === t.id} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </PlanCard>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        Just one test? <a href="#pay-per-analysis" className="underline underline-offset-4 hover:text-fg">Pay once, from $9</a>
      </p>
    </div>
  );
}

// One plan card. `p = null` = the Enterprise tab (custom pricing, a contact button).
function PlanCard({ p, signedIn, payments, current, offerPercent, children }: Props & { p: Plan | null; children?: React.ReactNode }) {
  const currentPlan = PLANS.find((x) => x.id === current && x.priceUsd > 0);
  if (!p) {
    return (
      <section className="plan-card relative flex flex-col rounded-3xl border border-line p-6" aria-labelledby="plan-enterprise">
        {children}
        <p id="plan-enterprise" className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted">
          {ENTERPRISE.name}
        </p>
        <h2 className="mt-3 text-xl xl:min-h-[2.5em] font-semibold leading-tight tracking-tight">Need more Crawlers?</h2>
        <p className="mt-1.5 text-sm text-muted xl:min-h-[2.9em]">More than 40,000 a month, or something custom.</p>
        <p className="mt-5 flex items-baseline gap-1">
          <span className="text-4xl font-bold tracking-tight">Custom</span>
        </p>
        <p className="mt-1 min-h-4 text-xs text-faint">Priced to your volume</p>
        <div className="plan-cta mt-5">
          <a href="#custom" className="btn btn-secondary w-full rounded-full">
            Contact us
          </a>
        </div>
        <ul className="mt-6 space-y-2.5 text-sm">
          {ENTERPRISE.features.map((f) => (
            <li key={f} className="flex gap-2.5">
              <Tick />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const free = p.priceUsd === 0;
  const hot = p.id === "growth";
  const monthly = p.priceUsd;
  const isCurrent = current === p.id;
  return (
            <section className={`plan-card relative flex flex-col rounded-3xl border p-6 ${hot ? "plan-rec" : "border-line"}`} aria-labelledby={`plan-${p.id}`}>
              {children}
              {/* "Most popular" / "Highest volume" floats on the card's top edge */}
              {p.badge && <span className={`plan-flag ${hot ? "" : "is-quiet"}`}>{p.badge}</span>}
              <p id={`plan-${p.id}`} className="text-[13px] font-semibold uppercase tracking-[0.1em] text-muted">
                {p.name}
              </p>
              <h2 className="mt-3 text-xl xl:min-h-[2.5em] font-semibold leading-tight tracking-tight">{p.title}</h2>
              <p className="mt-1.5 text-sm text-muted xl:min-h-[2.9em]">{p.note}</p>

              {/* price */}
              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-bold tracking-tight">{free ? "$0" : `$${Number.isInteger(monthly) ? monthly : monthly.toFixed(2)}`}</span>
                <span className="text-sm text-muted">{free ? "one time" : "/ month"}</span>
              </p>
              <p className="mt-1 min-h-4 text-xs text-faint">{free ? "No card needed" : "Billed monthly, cancel any time"}</p>
              {!free && offerPercent > 0 && (
                <p className="promo-line mt-2">
                  ${discounted(p.priceUsd, offerPercent)}/mo for {PROMO_MONTHS} months
                </p>
              )}
              {!free && offerPercent === 0 && p.id === "starter" && (
                <p className="promo-line mt-2">
                  $1 for the first month, then ${p.priceUsd}/mo
                </p>
              )}

              {/* the allowance, big and clear */}
              <p className="allow-line mt-4">
                <b>{n(p.customers)} Crawlers</b> {free ? "once" : "/ month"}
                <span>{free ? "1 Crawler = 1 simulated customer" : per100Label(p)}</span>
              </p>

              {/* the button */}
              <div className="plan-cta mt-auto pt-5">
                {free ? (
                  <Link href="/onboarding" className="btn btn-secondary w-full rounded-full">
                    Start
                  </Link>
                ) : !payments ? (
                  <span className="btn btn-secondary w-full cursor-default rounded-full opacity-60" aria-disabled>
                    {hot ? "Get Growth" : `Choose ${p.name}`}
                  </span>
                ) : isCurrent ? (
                  <span className="btn btn-ghost w-full cursor-default rounded-full" aria-disabled>
                    Your current plan
                  </span>
                ) : currentPlan ? (
                  <SwitchPlanButton
                    planId={p.id}
                    planName={p.name}
                    price={p.priceUsd}
                    upgrade={p.priceUsd > currentPlan.priceUsd}
                  />
                ) : current ? (
                  <ManageBilling className="btn btn-secondary w-full rounded-full" label="Manage billing" />
                ) : signedIn ? (
                  <BuyButton planId={p.id as PaidPlanId} label={hot ? "Get Growth" : `Choose ${p.name}`} primary={hot} />
                ) : (
                  <Link href="/signup?next=/pricing" className={`btn w-full rounded-full ${hot ? "btn-primary" : "btn-secondary"}`}>
                    {hot ? "Get Growth" : `Choose ${p.name}`}
                  </Link>
                )}
              </div>

              {/* what you get */}
              {p.includes && <p className="mt-6 text-sm font-semibold">{p.includes}</p>}
              <ul className={`${p.includes ? "mt-3" : "mt-6"} space-y-2.5 text-sm`}>
                {p.features.map((f) => (
                  <li key={f.text} className="flex gap-2.5">
                    <Tick />
                    <span>
                      {f.text}
                    </span>
                  </li>
                ))}
                {p.missing && (
                  <li className="flex gap-2.5 text-faint">
                    <Dash />
                    <span>{p.missing}</span>
                  </li>
                )}
              </ul>
            </section>
  );
}

function Tick() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="tick-green mt-px shrink-0" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  );
}
function Dash() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="mt-px shrink-0" aria-hidden>
      <path d="M7 12h10" />
    </svg>
  );
}
