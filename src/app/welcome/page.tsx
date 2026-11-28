// /welcome: PRIVATE. The short "set you up" questions right after sign-up, then the dashboard.
// Already done it? Straight on to where you were going.
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { AUTH_ENABLED } from "@/lib/supabase/config";
import { safePath } from "@/lib/safePath";
import Welcome from "@/components/Welcome";

export const metadata = { title: "Welcome", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; again?: string }> }) {
  const { next, again } = await searchParams;
  const to = safePath(next, "/dashboard");
  if (!AUTH_ENABLED) redirect("/dashboard");
  const user = await currentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent("/welcome")}`);
  if (user.user_metadata?.onboarded && !again) redirect(to);
  const name = String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? "").split(" ")[0].slice(0, 30);
  return <Welcome next={to} name={name} />;
}
