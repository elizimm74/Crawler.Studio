// /admin: PRIVATE (admins only). The founder's console: live numbers, every account (with email), and
// the "give credits" form. All data comes through /api/admin/* which call admin-only database functions, so
// even if someone guessed this address, the database would refuse them (and this page shows "not found").
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { AUTH_ENABLED } from "@/lib/supabase/config";
import AdminConsole from "@/components/admin/AdminConsole";

export const metadata = { title: "Admin console", robots: { index: false } };

export default async function AdminPage() {
  if (!AUTH_ENABLED) notFound();
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) notFound();
  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", auth.user.id).maybeSingle();
  if (!profile?.is_admin) notFound();
  return <AdminConsole />;
}
