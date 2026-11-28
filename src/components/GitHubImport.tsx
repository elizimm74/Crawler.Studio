"use client";
// "Import from GitHub": pick one of your repos and Crawler fills in its live website, or a
// PREVIEW of a branch that isn't live yet (Vercel, Netlify and others report previews to GitHub).
// Hidden when the GitHub app isn't set up, or for signed-out visitors (they just paste a URL).
import { useEffect, useState } from "react";

type Repo = { id: number; fullName: string; private: boolean; liveUrl: string | null; source: string | null; account: string; previews?: { branch: string; url: string; at: string }[]; about?: string };
type State = { enabled: boolean; signedIn?: boolean; connected?: boolean; repos?: Repo[]; accounts?: string[] };

// onPick gets the address to test, the repo's name and what the repo says it is (README / description),
// which pre-fills "what is it" for the simulated customers.
// inline (the DASHBOARD's GitHub panel): always shows the list and explains each state, including
// "not set up yet" (admins get the one-click setup link). Otherwise it's a small button (onboarding).
export default function GitHubImport({
  onPick,
  next = "/onboarding",
  inline = false,
  admin = false,
}: {
  onPick: (url: string, repo: string, about: string) => void;
  next?: string;
  inline?: boolean;
  admin?: boolean;
}) {
  const [state, setState] = useState<State | null>(null);
  const [openState, setOpen] = useState(false);
  const open = inline || openState;
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/github/repos")
      .then((r) => r.json())
      .then(setState)
      .catch(() => setError(true));
  }, []);

  if (error) return <p className="text-sm text-muted">Couldn&apos;t reach GitHub right now. Paste your website instead.</p>;
  if (inline && !state) return <p className="text-sm text-faint">Checking GitHub…</p>;
  if (!state?.enabled || state.signedIn === false) {
    if (!inline) return null;
    return admin ? (
      <div>
        <p className="text-sm text-muted">GitHub isn&apos;t set up for Crawler yet. As an admin you can do it once, in one click: it creates the Crawler GitHub App (read-only).</p>
        <a href="/admin/github" className="btn btn-primary mt-4 h-11 px-5 text-sm">
          <GitHubMark /> Set up GitHub (one time)
        </a>
      </div>
    ) : (
      <p className="text-sm text-muted">Connecting GitHub is coming very soon. Until then, start a simulation with your website&apos;s address.</p>
    );
  }
  if (!state.connected)
    return inline ? (
      <div>
        <p className="text-sm text-muted">
          Pick which repos Crawler may see (read-only: names, live and preview addresses, README). Then test any of them in one click: the live site, a
          branch preview, or the README as an idea.
        </p>
        <a href={`/api/github/install?next=${encodeURIComponent(next)}`} className="btn btn-primary mt-4 h-11 px-5 text-sm">
          <GitHubMark /> Connect GitHub
        </a>
      </div>
    ) : (
      <a href={`/api/github/install?next=${encodeURIComponent(next)}`} className="btn btn-ghost h-11 px-4 text-sm">
        <GitHubMark /> Import from GitHub
      </a>
    );

  const repos = state.repos ?? [];
  return (
    <div className="w-full">
      {inline ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">
            Connected{state.accounts?.length ? ` as ${state.accounts.join(", ")}` : ""} · {repos.length} repo{repos.length === 1 ? "" : "s"}
          </p>
          <a href={`/api/github/install?next=${encodeURIComponent(next)}`} className="btn btn-text h-9 px-2 text-xs">
            Add or remove repos
          </a>
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(!open)} className="btn btn-ghost h-11 px-4 text-sm" aria-expanded={open}>
          <GitHubMark /> {open ? "Hide your repos" : `Pick from GitHub (${repos.length})`}
        </button>
      )}
      {open && (
        <ul className="mt-3 max-h-80 divide-y divide-line overflow-y-auto rounded-xl border border-line">
          {repos.length === 0 && <li className="p-4 text-sm text-muted">No repos shared with Crawler yet. Add some in the GitHub app settings.</li>}
          {repos.map((r) => (
            <li key={r.id} className="p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {r.fullName} {r.private && <span className="text-xs text-faint">· private</span>}
                  </p>
                  <p className="truncate text-xs text-faint">{r.liveUrl ? `${r.liveUrl.replace(/^https?:\/\//, "")} · from the ${r.source}` : "No live website yet"}</p>
                  {r.about && <p className="mt-1 line-clamp-2 text-xs text-muted">{r.about}</p>}
                </div>
                {r.liveUrl ? (
                  <button type="button" onClick={() => (onPick(r.liveUrl!, r.fullName, r.about ?? ""), setOpen(false))} className="btn btn-secondary h-10 shrink-0 px-3 text-sm">
                    Test live site
                  </button>
                ) : (
                  <a
                    href={`/app?kind=idea&name=${encodeURIComponent(r.fullName.split("/")[1] ?? r.fullName)}&what=${encodeURIComponent(r.about ?? "")}`}
                    className="btn btn-secondary h-10 shrink-0 px-3 text-sm"
                    title="No website yet: test what the README describes"
                  >
                    Test as an idea
                  </a>
                )}
              </div>
              {(r.previews ?? []).map((p) => (
                <div key={p.branch} className="mt-2 flex items-center justify-between gap-3 rounded-lg bg-subtle px-3 py-2">
                  <p className="min-w-0 truncate text-xs">
                    <span className="font-medium">Preview</span> · branch <span className="font-mono">{p.branch}</span>
                  </p>
                  <button type="button" onClick={() => (onPick(p.url, r.fullName, r.about ?? ""), setOpen(false))} className="btn btn-text h-9 shrink-0 px-2 text-xs">
                    Test this preview
                  </button>
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-faint">
        Previews on Vercel are private by default: turn off Vercel Authentication for previews (Project → Settings → Deployment Protection), or test your
        localhost instead. Crawler only reads repo names, deployment addresses and README files (read-only), never your code. Manage access in{" "}
        <a href="/settings" className="underline underline-offset-2">
          Settings
        </a>
        .
      </p>
    </div>
  );
}

export function GitHubMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
