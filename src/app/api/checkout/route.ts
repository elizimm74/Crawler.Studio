// POST /api/checkout -> { url }  (the Stripe Checkout page)
//   { planId: "starter" | "growth" | "pro" | "agency" }          a MONTHLY subscription (annual was removed)
//   { packId: "test100" | "test250" | "test500" | "test1000" }    pay per analysis (one-time)
// Signed-in only. Prices come from src/lib/plans.ts, never the browser.
// Launch discount: the SERVER decides (the launch-week window, or a verified waitlist email, via the
// launch_offer() database function). At most ONE discount, monthly billing only, first 3 months.
// Someone who already has a live plan is sent to "Manage billing" instead of a second subscription.
import { NextResponse } from "next/server";
import { requireUser, jsonError } from "@/lib/supabase/api";
import { createCheckout, createPackCheckout, createPortal, paidPlan, stripeEnabled } from "@/lib/stripe";
import { findPack, launchDiscount, type Interval } from "@/lib/plans";
import { SITE_URL } from "@/lib/config";
import { safePath } from "@/lib/safePath";

export async function POST(req: Request) {
  if (!stripeEnabled()) return jsonError("Payments aren't switched on yet.", 503);
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const body = (await req.json().catch(() => ({}))) as { planId?: string; packId?: string; back?: string };
  const pack = findPack(body.packId);
  const plan = pack ? null : paidPlan(body.planId);
  if (!pack && !plan) return jsonError("Unknown plan.");
  const interval: Interval = "month"; // monthly only: annual billing was removed
  // the page to come back to after paying (the in-flow paywall); checked again inside stripe.ts
  const back = typeof body.back === "string" ? safePath(body.back, "") || null : null;
  try {
    const { user, supabase } = auth;
    const { data: profile } = await supabase.from("profiles").select("stripe_customer_id").eq("id", user.id).maybeSingle();
    const customer = (profile?.stripe_customer_id as string | null) ?? null;

    // Pay per analysis: always allowed, even with a subscription (it tops up Crawlers).
    if (pack) {
      // the $1 trial is once per account (migration 0036 refuses a second credit too)
      if (pack.id === "trial1") {
        const { data: bought } = await supabase.from("purchases").select("id").eq("user_id", user.id).eq("plan_id", "trial1").limit(1);
        if (bought && bought.length > 0) {
          return NextResponse.json({ error: "You've already used the $1 trial. Pick a pay-per-analysis option instead." }, { status: 409 });
        }
      }
      const url = await createPackCheckout(pack, { id: user.id, email: user.email, customer }, SITE_URL, back);
      return NextResponse.json({ url });
    }

    const { data: live } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("user_id", user.id)
      .in("status", ["active", "trialing", "past_due", "incomplete"])
      .limit(1);
    if (live?.length && customer) {
      return NextResponse.json({ url: await createPortal(customer, SITE_URL), manage: true });
    }

    // The one launch discount this person qualifies for (0 = none).
    let onWaitlist = false;
    let waitlistSize = 0;
    {
      const { data: offer } = await supabase.rpc("launch_offer");
      const o = (offer ?? {}) as { on_waitlist?: boolean; waitlist_size?: number };
      onWaitlist = Boolean(o.on_waitlist);
      waitlistSize = Number(o.waitlist_size ?? 0);
    }
    const discountPercent = launchDiscount({ interval, onWaitlist, waitlistSize });

    const intro = plan!.id === "starter" && discountPercent === 0; // $1 first month (Starter only)
    const url = await createCheckout(plan!, { id: user.id, email: user.email, customer }, SITE_URL, { discountPercent, back, intro });
    return NextResponse.json({ url, discountPercent, intro });
  } catch (err) {
    console.error("[checkout]", (err as Error).message);
    return jsonError("Couldn't open the payment page. Please try again.", 502);
  }
}
