// /example: a full sample report with MADE-UP data, no sign-up needed.
// The best way for a visitor to see what they'd get. Clearly labeled as an example.
import Link from "next/link";
import Report from "@/components/Report";
import AppReport from "@/components/app/AppReport";
import { Arrow } from "@/components/landing/UrlForm";
import { exampleAppRun, exampleWebsiteRun } from "@/lib/example";

export const metadata = {
  title: "Sample report (demo data)",
  alternates: { canonical: "/example" },
  description: "See a full Crawler report for a pretend website and a pretend app: score, drop-off, ranked fixes and rewritten copy.",
};

export default async function Example({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  const app = kind === "app";
  // Keep the made-up customers: the report's "Every simulated customer" list shows them one by one
  // (it showed "All 0" when they were stripped to save page weight).
  const website = exampleWebsiteRun();
  const appRun = exampleAppRun();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="border-b border-line pb-4">
        <p className="t-label">Illustrative report · MealMate</p>
        <p className="mt-2 text-sm text-muted">Simulated customers reviewed a fictional meal-planning {app ? "app" : "website"}.</p>
      </header>
      <nav className="flex gap-2" aria-label="Example type">
        <Link href="/example" aria-current={!app ? "page" : undefined} className={`chip ${!app ? "" : "opacity-70"}`} aria-pressed={!app}>
          Website test
        </Link>
        <Link href="/example?kind=app" aria-current={app ? "page" : undefined} className={`chip ${app ? "" : "opacity-70"}`} aria-pressed={app}>
          App test
        </Link>
      </nav>

      {app ? <AppReport run={appRun} demo /> : <Report run={website} demo />}

      <div className="paper bleed py-16 text-center">
        <div className="page">
          <h2 className="t-h1">Your turn.</h2>
          <p className="t-lead mx-auto mt-4 max-w-md">Your first simulation is free: 25 customers, no card.</p>
          <Link href="/onboarding" className="btn btn-primary mt-8 h-14 px-8 text-base">
            Test my site <Arrow />
          </Link>
        </div>
      </div>
    </div>
  );
}
