// GET /api/github/manifest?code=&state= : GitHub sends the admin here after creating the app from
// /admin/github. We check it's the same admin (signed state + is_admin), swap the one-time code for
// the app's settings, and store them ENCRYPTED with the service key (table github_app_config).
// The secrets never reach the browser.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/api";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { encryptJson } from "@/lib/crypto";
import { convertManifest, loadGithub } from "@/lib/github";
import { verifyManifestState } from "@/lib/githubState";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (q: string) => NextResponse.redirect(new URL(`/admin/github?${q}`, req.url));
  const auth = await requireUser();
  if (auth.error) return back("error=sign+in+first");
  const { data: profile } = await auth.supabase.from("profiles").select("is_admin").eq("id", auth.user.id).maybeSingle();
  if (!profile?.is_admin) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  if (!verifyManifestState(url.searchParams.get("state"), auth.user.id)) return back("error=expired%2C+start+again");
  try {
    const app = await convertManifest(url.searchParams.get("code") ?? "");
    const { error } = await supabaseAdmin()
      .from("github_app_config")
      .upsert({
        id: 1,
        app_id: app.id,
        slug: app.slug,
        client_id: app.client_id,
        client_secret_enc: encryptJson(app.client_secret),
        private_key_enc: encryptJson(app.pem),
        html_url: app.html_url,
        created_by: auth.user.id,
      });
    if (error) throw new Error(error.message);
    await loadGithub(true);
    return back("done=1");
  } catch (err) {
    console.error("[github/manifest]", (err as Error).message);
    return back(`error=${encodeURIComponent((err as Error).message.slice(0, 80))}`);
  }
}
