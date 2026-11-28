// /admin/github: PRIVATE (admins only). ONE-CLICK setup of the Crawler GitHub App.
// Before: creating the app meant copying 5 secret values into Vercel by hand. Now: press the button,
// approve on GitHub, and GitHub hands the settings back to /api/github/manifest, which stores them
// ENCRYPTED in the database (table github_app_config, migration 0030). No secret is ever shown here.
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { AUTH_ENABLED } from "@/lib/supabase/config";
import { appManifest, githubEnabled, loadGithub } from "@/lib/github";
import { signManifestState } from "@/lib/githubState";

export const metadata = { title: "GitHub setup", robots: { index: false } };

export default async function GitHubSetup({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  if (!AUTH_ENABLED) notFound();
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) notFound();
  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", auth.user.id).maybeSingle();
  if (!profile?.is_admin) notFound(); // only admins see this page

  const { done, error } = await searchParams;
  await loadGithub(true);
  const ready = githubEnabled();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const origin = `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
  const missing = [!process.env.SUPABASE_SECRET_KEY && "SUPABASE_SECRET_KEY", !process.env.CREDENTIALS_KEY && "CREDENTIALS_KEY"].filter(Boolean) as string[];
  const manifest = JSON.stringify(appManifest(origin, "Crawler Studio"));
  const state = signManifestState(auth.user.id);

  return (
    <div className="mx-auto max-w-2xl">
      <p className="t-label">private · admins only</p>
      <h1 className="t-h1 mt-4">Connect GitHub</h1>
      <p className="t-lead mt-3">
        This creates the Crawler GitHub App in one click. People can then connect their repos, and Crawler sends simulated customers to
        each repo&apos;s live site or preview.
      </p>

      {done && <p className="card mt-6 p-4 text-sm">Done: the GitHub App was created and saved. Now install it on your own repos below.</p>}
      {error && (
        <p role="alert" className="card mt-6 p-4 text-sm">
          That didn&apos;t work ({error.slice(0, 120)}). Try again, or ask Claude to read the server logs.
        </p>
      )}

      {ready ? (
        <div className="card mt-8 p-6">
          <p className="font-medium">GitHub is connected ✓</p>
          <p className="mt-2 text-sm text-muted">
            The app is set up. Install it on the repos you want to test (you choose which ones on GitHub), then pick them in a new test.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href="/api/github/install?next=/onboarding" className="btn btn-primary h-11 px-5">
              Install on my repos
            </a>
            <Link href="/onboarding" className="btn btn-secondary h-11 px-5">
              Start a test from a repo
            </Link>
          </div>
        </div>
      ) : missing.length ? (
        <div className="card mt-8 p-6 text-sm">
          <p className="font-medium">One thing first</p>
          <p className="mt-2 text-muted">
            The server needs {missing.join(" and ")} in Vercel&apos;s Environment Variables to store the GitHub settings safely. Add{" "}
            {missing.length > 1 ? "them" : "it"}, redeploy, then come back here.
          </p>
        </div>
      ) : (
        <form action={`https://github.com/settings/apps/new?state=${encodeURIComponent(state)}`} method="post" className="card mt-8 p-6">
          <input type="hidden" name="manifest" value={manifest} />
          <p className="font-medium">Create the Crawler GitHub App</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Read-only: repo names, deployments (live and preview addresses) and README files. It can&apos;t change anything.</li>
            <li>It&apos;s created on your GitHub account. If the name &quot;Crawler Studio&quot; is taken, GitHub lets you change it.</li>
            <li>Return address: {origin}. Do this from the site people use (crawler.studio), not a preview.</li>
          </ul>
          <button type="submit" className="btn btn-primary mt-5 h-12 px-6">
            Create on GitHub
          </button>
        </form>
      )}
    </div>
  );
}
