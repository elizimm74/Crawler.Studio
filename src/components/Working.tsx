"use client";

import ScanPage from "./loading/ScanPage";

// Crawls report completion or failure. While waiting, explain their scope
// without attributing unreported milestones or percentages to the worker.
export default function Working({
  label,
  title,
  lines,
  kind = "page",
}: {
  label: string;
  title: string;
  lines: string[];
  expectSeconds?: number;
  kind?: "page" | "phone";
}) {
  return (
    <section className="grid items-center gap-8 md:grid-cols-2">
      <div className="min-w-0" role="status">
        <p className="t-label [overflow-wrap:anywhere]">{label}</p>
        <h1 className="t-h1 mt-4">{title}</h1>
        <p className="mt-3 text-muted">Keep this tab open. Your product details will appear here for review.</p>
        <details className="mt-6">
          <summary>What Crawler checks</summary>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted">
            {lines.map(line => <li key={line}>{line}</li>)}
          </ul>
        </details>
      </div>
      <div className="hidden min-w-0 sm:block" aria-hidden="true"><ScanPage kind={kind} locked={0} /></div>
    </section>
  );
}
