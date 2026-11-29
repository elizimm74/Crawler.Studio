// THE IN-FLOW PAYWALL: one plans sheet that opens IN PLACE (no jump to the Pricing page) when:
//   locked   - a free-trial report: the score and top reasons are visible, the rest is locked
//   no_tests - starting a test after the free one is used
//   limit    - more Crawlers than are left this month
//   no_ads   - a video / ad test on a plan without Ad Analysis
//   size     - picking a bigger crowd than the free trial allows
// The database still decides who may do what (start_test, analyze_guard, test_report). This file only
// opens the sheet; the sheet lives in layout.tsx (PaywallSheet.tsx) and listens for the event.
export type PaywallReason = "locked" | "no_tests" | "limit" | "no_ads" | "size";
const REASONS: PaywallReason[] = ["locked", "no_tests", "limit", "no_ads", "size"];
export const PAYWALL_EVENT = "crawler:paywall";

export function openPaywall(reason: PaywallReason) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: { reason } }));
}

// Our API answers "payment required" (402) with { paywall: "<reason>" }. Returns true when it
// opened the sheet, so the caller can skip showing an error message.
export function paywallFrom(status: number, body: unknown): boolean {
  const reason = (body as { paywall?: unknown } | null)?.paywall;
  if (status !== 402 || typeof reason !== "string" || !REASONS.includes(reason as PaywallReason)) return false;
  openPaywall(reason as PaywallReason);
  return true;
}

// What the sheet says for each reason. Plain words, no countdowns or fake scarcity.
export const PAYWALL_COPY: Record<PaywallReason, { label: string; title: string; line: string }> = {
  locked: {
    label: "unlock your report",
    title: "See exactly what to fix.",
    line: "Any plan, or paying for one analysis, unlocks this report straight away: every fix, every customer and the fix prompt. Nothing to re-run.",
  },
  no_tests: {
    label: "keep testing",
    title: "You've used your free test.",
    line: "Pick a monthly plan to test every change, or pay once for your next analysis. Either one also unlocks your first report.",
  },
  limit: {
    label: "more crawlers",
    title: "Not enough Crawlers left for that test.",
    line: "Pay once for this analysis, or move to a bigger plan. You can also go back and pick a smaller crowd.",
  },
  no_ads: {
    label: "ad analysis",
    title: "Ad and video tests start on Growth.",
    line: "Simulated viewers watch your video frame by frame and say where they'd swipe away. It comes with Growth and up.",
  },
  size: {
    label: "bigger crowds",
    title: "Test with up to 1,000 customers.",
    line: "Your free test uses 25 simulated customers. Plans and one-time analyses let you pick 100, 250, 500 or 1,000.",
  },
};
