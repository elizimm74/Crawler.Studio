// A real-looking result BEFORE the account form (founder's Crawler test, 2026-12-01: "306 dropped
// at signup: visitors can't see what a report looks like before creating an account").
// Built from the made-up MealMate example (src/lib/example.ts via homeDemo), the same data as
// /example, and labelled as made up so nobody mistakes it for a real company's result.
import Link from "next/link";
import { homeDemo } from "@/lib/homeDemo";

export default function SampleResult() {
  const d = homeDemo().sample;
  const pct = (n: number) => Math.round((n / d.total) * 100);
  const top = d.objections[0];
  const fix = d.fixes[0];
  return (
    <aside className="card sample-result p-6 sm:p-8" aria-labelledby="sample-title">
      <p className="t-label">Sample result · made-up startup</p>
      <h2 id="sample-title" className="mt-3 text-lg font-semibold">
        {d.host}
      </h2>
      <p className="mt-5 flex items-baseline gap-2">
        <span className="text-6xl font-semibold tracking-tight tabular-nums">{d.buy}</span>
        <span className="text-muted">of {d.total} would sign up</span>
      </p>
      {/* would / might / wouldn't, as one bar */}
      <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-line" aria-hidden>
        <span className="bg-fg" style={{ width: `${pct(d.buy)}%` }} />
        <span className="bg-[#8c8c8c]" style={{ width: `${pct(d.maybe)}%` }} />
      </div>
      <p className="mt-2 text-xs text-faint">
        {d.buy} would · {d.maybe} might · {d.no} wouldn&apos;t
      </p>
      {top && (
        <div className="mt-6">
          <p className="t-label">Top reason people left</p>
          <p className="mt-1.5 font-medium capitalize">
            {top.category} <span className="font-normal text-muted normal-case">· {top.count} people</span>
          </p>
          {top.example && <p className="mt-1 text-sm text-muted">&ldquo;{top.example}&rdquo;</p>}
        </div>
      )}
      {fix && (
        <div className="mt-5">
          <p className="t-label">First fix</p>
          <p className="mt-1.5 font-medium">{fix.title}</p>
          <p className="mt-1 text-sm text-muted">Could win back about {fix.winBack} of {d.total} simulated customers.</p>
        </div>
      )}
      <Link href="/example" className="btn btn-secondary mt-7 h-11 w-full text-sm">
        See the full sample report
      </Link>
      <p className="mt-3 text-center text-xs text-faint">Made-up example data. Your test uses your own site.</p>
    </aside>
  );
}
