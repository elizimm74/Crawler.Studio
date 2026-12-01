// GET /api/admin/users/<id>: everything about one account, READ ONLY (admins only, enforced in the database).
import { NextResponse } from "next/server";
import { requireUser, jsonError } from "@/lib/supabase/api";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError("That isn't an account id.", 400);
  const { data, error } = await auth.supabase.rpc("admin_user_detail", { p_user: id });
  if (error) {
    const admin = error.message.includes("Admins only");
    return jsonError(admin ? "Admins only." : error.message.includes("No such") ? "No such account." : "Couldn't load the account.", admin ? 403 : 404);
  }
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
