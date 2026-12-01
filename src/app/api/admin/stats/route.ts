// GET /api/admin/stats: the live numbers for /admin. The DATABASE checks that you're an admin
// (admin_live_stats raises "Admins only." for everyone else), so this route can't leak anything by itself.
import { NextResponse } from "next/server";
import { requireUser, jsonError } from "@/lib/supabase/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const { data, error } = await auth.supabase.rpc("admin_live_stats");
  if (error) return jsonError(error.message.includes("Admins only") ? "Admins only." : "Couldn't load stats.", error.message.includes("Admins only") ? 403 : 500);
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
