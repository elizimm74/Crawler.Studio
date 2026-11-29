// GET /api/status -> { state: "ok" | "paused" | "offline" | "unknown", details? (admins only) }
// Is testing working right now? Read from the worker's own status (migration 0032).
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const { data } = await auth.supabase.rpc("ai_status").then(
    (r) => r,
    () => ({ data: null }),
  );
  return NextResponse.json(data ?? { state: "unknown" });
}
