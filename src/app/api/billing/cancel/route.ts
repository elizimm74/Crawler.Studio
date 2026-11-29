// POST /api/billing/cancel { reason, detail? }  -> cancel your monthly plan at the end of the paid month
// POST /api/billing/cancel { undo: true }       -> keep your plan after all
// Signed-in only. Uses YOUR subscription (read with your own login, RLS) and Stripe double-checks it
// belongs to you. The reason is saved for the founder (save_cancel_reason) and sent to Stripe.
// Access: you keep the plan until the month you paid for ends; then it stops (webhook + database date check).
import { NextResponse } from "next/server";
import { requireUser, jsonError } from "@/lib/supabase/api";
import { isCancelReason, setCancel, stripeEnabled } from "@/lib/stripe";

export async function POST(req: Request) {
  if (!stripeEnabled()) return jsonError("Payments aren't switched on yet.", 503);
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const body = (await req.json().catch(() => ({}))) as { reason?: unknown; detail?: unknown; undo?: unknown };
  const undo = body.undo === true;
  if (!undo && !isCancelReason(body.reason)) return jsonError("Pick a reason (it helps us fix it).");
  const detail = typeof body.detail === "string" ? body.detail.trim().slice(0, 500) : "";

  const { data: sub } = await auth.supabase
    .from("subscriptions")
    .select("id, status")
    .in("status", ["active", "trialing", "past_due"])
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!sub) return jsonError("You don't have a monthly plan to cancel.", 404);

  try {
    const until = await setCancel(sub.id as string, auth.user.id, !undo, isCancelReason(body.reason) ? body.reason : undefined, detail);
    if (!undo && isCancelReason(body.reason)) {
      // never block the cancel on this: a failed save only loses the feedback
      await auth.supabase.rpc("save_cancel_reason", { p_sub: sub.id, p_reason: body.reason, p_detail: detail || null }).then(
        () => null,
        () => null,
      );
    }
    return NextResponse.json({ ok: true, until });
  } catch (err) {
    console.error("[billing/cancel]", (err as Error).message);
    return jsonError(undo ? "Couldn't undo the cancellation. Please try again." : "Couldn't cancel right now. Nothing was changed. Please try again, or use Manage billing.", 502);
  }
}
