"use client";
// The dashboard's GitHub panel: connect your repos, then send the crawlers to one in a click.
// "Test live site" / "Test this preview" start the website test straight away (/app?url=..., the
// README's description pre-fills "what is it"); a repo with no website can be tested as an idea.
import { useRouter } from "next/navigation";
import GitHubImport, { GitHubMark } from "@/components/GitHubImport";

export default function GitHubPanel({ admin }: { admin: boolean }) {
  const router = useRouter();
  return (
    <section aria-label="GitHub" className="gh-panel fl-panel p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <GitHubMark />
        <p className="fl-label">Your GitHub repos</p>
      </div>
      {/* empty while GitHub isn't set up (or still loading): the whole panel hides (CSS .gh-panel) */}
      <div className="gh-body mt-4">
        <GitHubImport
          inline
          admin={admin}
          next="/dashboard"
          onPick={(url, _repo, about) => {
            const q = new URLSearchParams({ url });
            if (about) q.set("what", about.slice(0, 200));
            router.push(`/app?${q}`);
          }}
        />
      </div>
    </section>
  );
}
