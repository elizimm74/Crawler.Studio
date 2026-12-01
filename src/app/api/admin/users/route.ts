// GET /api/admin/users?q=<email or id>&offset=0: the people list (admins only, enforced in the database).
import { NextResponse } from "next/server";
import { requireUser, jsonError } from "@/lib/supabase/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").slice(0, 100);
  const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);
  const { data, error } = await auth.supabase.rpc("admin_users", { p_search: q, p_limit: 25, p_offset: offset });
  if (error) return jsonError(error.message.includes("Admins only") ? "Admins only." : "Couldn't load people.", error.message.includes("Admins only") ? 403 : 500);
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
