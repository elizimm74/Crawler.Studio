"use client";
// THE HOME PAGE'S INTERACTIVE SAMPLE REPORT (founder's merge brief, 2026-11-25: "a detailed,
// interactive sample report: purchase intent, objections, conversion friction, persona-level
// feedback, audience breakdown, recommended improvements; sample data clearly labelled").
// Six tabs, all fed by the made-up MealMate demo run (src/lib/homeDemo.ts), which is produced by
// the REAL counting code, so the numbers add up exactly like a real report. Labelled "illustrative".
import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { SampleData } from "@/components/landing/home/SampleReport";
import type { FunnelRow } from "@/lib/homeDemo";

const TABS = ["Signup intent", "Objections", "Friction", "Personas", "Audience", "Recommendations"] as const;
const VERDICT = { buy: "Would sign up", maybe: "Maybe", no: "Wouldn’t sign up" } as const;
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

export default function ReportLab({ data, funnel, evidence }: { data: SampleData; funnel: FunnelRow[]; evidence?: string }) {
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const tab = TABS[active];

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = {
      ArrowLeft: (index + TABS.length - 1) % TABS.length,
      ArrowRight: (index + 1) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  }
  const [who, setWho] = useState<"all" | "buy" | "maybe" | "no">("all");
  const lostTotal = funnel.reduce((a, r) => a + r.lost, 0);
  const worst = [...funnel].sort((a, b) => b.lost - a.lost)[0];
  const people = data.people.filter((p) => who === "all" || p.verdict === who);

  return (
    <div className="rl">
      {/* the report's own header, like the real one */}
      <div className="rl-top">
        <div className="min-w-0">
          <p className="rl-kicker">Illustrative data</p>
          <p className="truncate text-lg font-semibold tracking-tight">{data.host}</p>
        </div>
        <p className="rl-meta">
          {data.total} simulated customers
        </p>
      </div>

      <div className="rl-tabs" role="tablist" aria-label="Sample report sections">
        {TABS.map((t, index) => (
          <button
            key={t}
            ref={(button) => { buttons.current[index] = button; }}
            role="tab"
            type="button"
            tabIndex={active === index ? 0 : -1}
            aria-selected={active === index}
            aria-controls={`${id}-panel`}
            id={`${id}-tab-${index}`}
            onClick={() => setActive(index)}
            onKeyDown={(event) => moveTab(event, index)}
            className="rl-tab"
          >
            {t}
          </button>
        ))}
      </div>

      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} tabIndex={0} className="rl-body" key={tab}>
        {tab === "Signup intent" && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div>
              {data.fixes[0] && <>
                <h3 className="rehearsal-finding">{data.fixes[0].title}</h3>
                {evidence ? <blockquote className="mt-3 text-muted">“{evidence}”<cite className="mt-1 block text-xs not-italic">Simulated customer · MealMate</cite></blockquote> : <p className="mt-3 text-muted">{data.fixes[0].problem}</p>}
                <p className="mt-4">{data.fixes[0].change}</p>
              </>}
            </div>
            <div>
              <p className="mb-4 font-medium">{data.buy} of {data.total} would sign up ({pct(data.buy, data.total)}%)</p>
              <div className="rl-stack" aria-hidden>
                <i className="is-buy" style={{ flexGrow: data.buy }} />
                <i className="is-maybe" style={{ flexGrow: data.maybe }} />
                <i className="is-no" style={{ flexGrow: data.no }} />
              </div>
              <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                {(
                  [
                    ["buy", data.buy],
                    ["maybe", data.maybe],
                    ["no", data.no],
                  ] as const
                ).map(([k, n]) => (
                  <li key={k} className="rl-cell">
                    <span className={`rl-dot is-${k}`} aria-hidden />
                    <p className="mt-2 text-2xl font-semibold tabular-nums">{n}</p>
                    <p className="text-xs text-muted">
                      {VERDICT[k]} · {pct(n, data.total)}%
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "Objections" && (
          <ul className="space-y-4">
            {data.objections.map((o) => (
              <li key={o.category} className="rl-row">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-medium capitalize">
                    {o.category}
                  </p>
                  <p className="text-sm tabular-nums text-muted">
                    {o.count} customers · {o.pct}% of customers who hesitated or declined
                  </p>
                </div>
                <div className="rl-bar mt-2" aria-hidden>
                  <i style={{ width: `${o.pct}%` }} />
                </div>
                {o.example && <p className="mt-2 text-sm italic text-muted">&ldquo;{o.example}&rdquo;</p>}
              </li>
            ))}
          </ul>
        )}

        {tab === "Friction" && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
            <ol className="space-y-4">
              {funnel.map((r, i) => (
                <li key={r.step} className="rl-row">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="font-medium">
                      <span className="rl-n">Step {i + 1}</span> {r.label}
                    </p>
                    <p className="text-sm tabular-nums text-muted">{r.lost} left here</p>
                  </div>
                  <div className="rl-bar mt-2" aria-hidden>
                    <i style={{ width: `${pct(r.lost, lostTotal)}%` }} />
                  </div>
                </li>
              ))}
            </ol>
            {worst && (
              <div className="rl-callout">
                <p className="rl-kicker">Biggest drop</p>
                <p className="mt-2 text-xl font-semibold tracking-tight">{worst.label}</p>
                <p className="mt-2 text-sm text-muted">
                  {worst.lost} of the {lostTotal} customers who didn&apos;t sign up stopped here. Fix this step first.
                </p>
              </div>
            )}
          </div>
        )}

        {tab === "Personas" && (
          <div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter customers">
              {(["all", "buy", "maybe", "no"] as const).map((k) => (
                <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)} className="chip">
                  {k === "all" ? "Everyone" : VERDICT[k]}
                </button>
              ))}
            </div>
            <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              {people.slice(0, 6).map((p, i) => (
                <li key={i} className="rl-cell">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="break-words text-sm font-medium capitalize">{p.label}</p>
                    <span className={`rl-chip is-${p.verdict}`}>{VERDICT[p.verdict]}</span>
                  </div>
                  <p className="mt-3 text-[15px] leading-snug">&ldquo;{p.quote}&rdquo;</p>
                  <dl className="mt-3 space-y-1 text-xs text-muted">
                    <div>
                      <dt className="inline font-medium text-fg">Why they came: </dt>
                      <dd className="inline">{p.motive}</dd>
                    </div>
                    {p.verdict !== "buy" && (
                      <div>
                        <dt className="inline font-medium text-fg">What stopped them: </dt>
                        <dd className="inline">{p.reason}</dd>
                      </div>
                    )}
                  </dl>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "Audience" && (
          <div className="grid gap-8 md:grid-cols-2">
            {data.segments.map((seg) => (
              <div key={seg.label}>
                <p className="rl-kicker">Signup intent by {seg.label}</p>
                <ul className="mt-4 space-y-3">
                  {seg.rows.map((r) => (
                    <li key={r.value} className="grid grid-cols-[minmax(0,8rem)_minmax(2rem,1fr)_3.5rem] items-center gap-3 text-sm">
                      <span className="break-words capitalize">{r.value}</span>
                      <span className="rl-bar" aria-hidden>
                        <i style={{ width: `${Math.round(r.buyRate * 100)}%` }} />
                      </span>
                      <span className="text-right tabular-nums text-muted">{Math.round(r.buyRate * 100)}%</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-muted">Groups of 3 or more customers only.</p>
              </div>
            ))}
          </div>
        )}

        {tab === "Recommendations" && (
          <ol className="space-y-3">
            {data.fixes.slice(0, 4).map((f, i) => (
              <li key={f.title} className="rl-fix">
                <span className="rl-rank" aria-hidden>
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold tracking-tight">{f.title}</p>
                    <span className="rl-chip">{f.priority}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{f.problem}</p>
                  <p className="mt-2 text-sm">
                    <span className="font-medium">Do this: </span>
                    {f.change}
                  </p>
                </div>
                <span className="rl-win" title="Simulated customers this fix could win back">
                  +{f.winBack}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <p className="rl-foot">This sample uses a fictional site. Your report uses your website and the audience you choose.</p>
    </div>
  );
}
