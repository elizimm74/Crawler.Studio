// POST /api/admin/grant { userId, amount, note? }: give (or take back) extra Crawlers.
// They never expire and count as paid Crawlers (full reports) but do NOT unlock Ad Analysis. The change is
// logged with your name. Admins only: the DATABASE refuses everyone else, so this can't be forged from a browser.
import { NextResponse } from "next/server";
import { requireUser, jsonError } from "@/lib/supabase/api";

export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const b = (await req.json().catch(() => ({}))) as { userId?: unknown; amount?: unknown; note?: unknown };
  const amount = Number(b.amount);
  if (typeof b.userId !== "string" || !/^[0-9a-f-]{36}$/i.test(b.userId)) return jsonError("Pick an account first.", 400);
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 100000) return jsonError("Amount must be a whole number between 1 and 100,000 (negative takes some back).", 400);
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 200) : "";
  const { data, error } = await auth.supabase.rpc("admin_grant_crawlers", { p_user: b.userId, p_amount: amount, p_note: note || null });
  if (error) return jsonError(error.message.includes("Admins only") ? "Admins only." : error.message.slice(0, 160), error.message.includes("Admins only") ? 403 : 400);
  return NextResponse.json(data);
}
