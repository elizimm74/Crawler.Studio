"use client";
// The admin console (founder: "email and account access so I can grant people credits, see live stats, full max info").
// Three parts: LIVE (refreshes every 10s), PEOPLE (search by email, open an account), and the account panel with
// "Give Crawlers". Read-only on accounts: you can look and add/remove extra Crawlers, but never act as a person.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

type J = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const usd = (c: unknown) => `$${((Number(c) || 0) / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const money = (v: unknown) => `$${(Number(v) || 0).toFixed(2)}`;
const n = (v: unknown) => (Number(v) || 0).toLocaleString("en-US");
const ago = (iso?: string | null) => {
  if (!iso) return "never";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 90) return `${Math.round(s)}s ago`;
  if (s < 5400) return `${Math.round(s / 60)}m ago`;
  if (s < 129600) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};

function Bars({ data, label }: { data: { t: string; n: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <div role="img" aria-label={label} className="flex h-16 items-end gap-[3px]">
      {data.map((d) => (
        <div key={d.t} title={`${new Date(d.t).toLocaleString()}: ${d.n}`} className="flex-1 rounded-sm bg-fg" style={{ height: `${Math.max(4, (d.n / max) * 100)}%`, opacity: d.n ? 0.9 : 0.15 }} />
      ))}
    </div>
  );
}
const Stat = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="card p-4">
    <p className="t-label">{label}</p>
    <p className="t-number mt-1 text-3xl">{value}</p>
    {sub && <p className="mt-1 text-xs text-faint">{sub}</p>}
  </div>
);

export default function AdminConsole() {
  const [stats, setStats] = useState<J | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [people, setPeople] = useState<{ total: number; rows: J[] } | null>(null);
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    const r = await fetch("/api/admin/stats", { cache: "no-store" });
    if (!r.ok) return setErr((await r.json().catch(() => ({}))).error ?? "Couldn't load stats.");
    setErr("");
    setStats(await r.json());
  }, []);
  useEffect(() => {
    loadStats();
    const t = setInterval(loadStats, 10_000);
    return () => clearInterval(t);
  }, [loadStats]);

  const loadPeople = useCallback(async (query: string, off: number) => {
    const r = await fetch(`/api/admin/users?q=${encodeURIComponent(query)}&offset=${off}`, { cache: "no-store" });
    if (r.ok) setPeople(await r.json());
  }, []);
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => loadPeople(q, offset), 250);
    return () => clearTimeout(debounce.current);
  }, [q, offset, loadPeople]);

  const w = stats?.worker as J | undefined;
  const aiOk = w?.ai === "ok";
  return (
    <div className="mx-auto max-w-6xl">
      <p className="t-label">private · admins only</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <h1 className="t-h1">Admin console</h1>
        <div className="flex gap-2 text-sm">
          <Link href="/admin/insights" className="btn btn-secondary h-10 px-4">Marketing insights</Link>
          <Link href="/dashboard" className="btn btn-secondary h-10 px-4">Dashboard</Link>
        </div>
      </div>
      {err && <p role="alert" className="mt-4 rounded-lg border border-line p-3 text-sm">{err}</p>}

      {/* ---------- LIVE ---------- */}
      <section className="mt-8" aria-label="Live">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-fg" aria-hidden />
          <h2 className="t-label">Live · updates every 10 seconds{stats ? ` · ${new Date(stats.now).toLocaleTimeString()}` : ""}</h2>
        </div>
        {!stats ? (
          <p className="mt-4 text-sm text-muted">Loading…</p>
        ) : (
          <>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Testing machine" value={w ? (aiOk ? "Online" : w.ai === "rejected" || w.ai === "missing" ? "AI key problem" : "Check") : "Not seen"} sub={w ? `AI ${w.ai}${w.version ? ` · v${String(w.version).slice(0, 7)}` : ""} · seen ${ago(w.seenAt)}` : "no heartbeat yet"} />
              <Stat label="Queue" value={`${n(stats.queue.queued)} waiting`} sub={`${n(stats.queue.running)} running · oldest wait ${stats.queue.oldest_wait_sec}s · ${n(stats.queue.failed_24h)} failed jobs (24h)`} />
              <Stat label="Tests live now" value={n(stats.tests.live)} sub={`${n(stats.tests.today)} started today · ${n(stats.tests.h24)} in 24h`} />
              <Stat label="Failed tests (24h)" value={n(stats.tests.failed_24h)} sub={`${n(stats.tests.done_today)} finished today`} />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Revenue today" value={usd(stats.money.today)} sub={`week ${usd(stats.money.week)} · 30 days ${usd(stats.money.month)}`} />
              <Stat label="MRR (approx.)" value={usd(stats.money.mrr)} sub={Object.entries(stats.money.subs as Record<string, number>).map(([k, v]) => `${v} ${k}`).join(" · ") || "no paying subscribers yet"} />
              <Stat label="All-time revenue" value={usd(stats.money.all)} sub={`${n(stats.money.failing)} failing cards · ${n(stats.money.cancelling)} cancelling`} />
              <Stat label="AI cost" value={money(stats.tests.ai_cost_today)} sub={`7 days ${money(stats.tests.ai_cost_week)} · all-time ${money(stats.tests.ai_cost_all)}`} />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Accounts" value={n(stats.users.total)} sub={`${n(stats.users.today)} today · ${n(stats.users.d7)} in 7 days · ${n(stats.users.verified)} verified`} />
              <Stat label="Signed in (24h)" value={n(stats.users.signed_in_24h)} />
              <Stat label="Customers simulated" value={n(stats.tests.customers_all)} sub={`${n(stats.tests.customers_today)} today`} />
              <Stat label="Waitlist" value={n(stats.users.waitlist)} />
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-3">
              <div className="card p-4"><p className="t-label">Tests per hour (24h)</p><div className="mt-3"><Bars data={stats.series.tests_hourly} label="Tests per hour" /></div></div>
              <div className="card p-4"><p className="t-label">Sign-ups per day (14 days)</p><div className="mt-3"><Bars data={stats.series.signups_daily} label="Sign-ups per day" /></div></div>
              <div className="card p-4"><p className="t-label">Revenue per day (14 days)</p><div className="mt-3"><Bars data={stats.series.revenue_daily} label="Revenue per day" /></div></div>
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              <div className="card p-4">
                <p className="t-label">Running now</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {(stats.running_now as J[]).length === 0 && <li className="text-muted">Nothing is running.</li>}
                  {(stats.running_now as J[]).map((t) => (
                    <li key={t.id} className="flex justify-between gap-3"><span className="truncate">{t.url} <span className="text-faint">· {t.email ?? "?"}</span></span><span className="shrink-0 text-faint">{t.status}{t.stage ? ` · ${t.stage}` : ""} · {ago(t.created_at)}</span></li>
                  ))}
                </ul>
              </div>
              <div className="card p-4">
                <p className="t-label">Latest sign-ups</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {(stats.recent_signups as J[]).map((u) => (
                    <li key={u.id} className="flex justify-between gap-3"><button className="truncate text-left underline-offset-2 hover:underline" onClick={() => setOpen(u.id)}>{u.email}</button><span className="shrink-0 text-faint">{u.verified ? "verified" : "unverified"}{u.heard_from ? ` · ${u.heard_from}` : ""} · {ago(u.created_at)}</span></li>
                  ))}
                </ul>
              </div>
              <div className="card p-4">
                <p className="t-label">Recent failures</p>
                <ul className="mt-2 space-y-2 text-sm">
                  {(stats.recent_failures as J[]).length === 0 && <li className="text-muted">None. 🎉</li>}
                  {(stats.recent_failures as J[]).map((t) => (
                    <li key={t.id}><span className="text-faint">{ago(t.created_at)} · {t.email ?? "?"} · </span>{t.url}<br /><span className="text-xs text-muted">{String(t.error ?? "no reason saved").slice(0, 160)}</span></li>
                  ))}
                </ul>
              </div>
              <div className="card p-4">
                <p className="t-label">Activity feed</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {(stats.recent_events as J[]).map((e, i) => (
                    <li key={i} className="flex justify-between gap-3"><span className="truncate">{e.kind}{e.data?.email ? ` · ${e.data.email}` : ""}{e.data?.plan ? ` · ${e.data.plan}` : ""}{e.data?.amount ? ` · ${usd(e.data.amount)}` : ""}</span><span className="shrink-0 text-faint">{ago(e.created_at)}</span></li>
                  ))}
                </ul>
                {(stats.grants_recent as J[]).length > 0 && (
                  <>
                    <p className="t-label mt-4">Recent grants by admins</p>
                    <ul className="mt-2 space-y-1 text-sm">
                      {(stats.grants_recent as J[]).map((g, i) => (
                        <li key={i} className="flex justify-between gap-3"><span className="truncate">{g.crawlers > 0 ? "+" : ""}{n(g.crawlers)} to {g.email ?? "?"}{g.note ? ` · ${g.note}` : ""}</span><span className="shrink-0 text-faint">{ago(g.created_at)}</span></li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* ---------- PEOPLE ---------- */}
      <section className="mt-12" aria-label="People">
        <h2 className="t-label">People{people ? ` · ${n(people.total)}` : ""}</h2>
        <label className="sr-only" htmlFor="admin-q">Search by email or account id</label>
        <input id="admin-q" className="field mt-3 w-full max-w-md" placeholder="Search by email or account id" value={q} onChange={(e) => { setOffset(0); setQ(e.target.value); }} />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <caption className="sr-only">Accounts</caption>
            <thead className="text-xs text-faint">
              <tr>{["Email", "Joined", "Last sign-in", "Plan", "Extra Crawlers", "Tests", "Paid", ""].map((h) => <th key={h} scope="col" className="py-2 pr-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {(people?.rows ?? []).map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="py-2 pr-3">{u.email}{u.is_admin ? <span className="ml-2 text-xs text-faint">admin</span> : null}{u.verified ? null : <span className="ml-2 text-xs text-faint">unverified</span>}</td>
                  <td className="pr-3 text-muted">{ago(u.created_at)}</td>
                  <td className="pr-3 text-muted">{ago(u.last_sign_in_at)}</td>
                  <td className="pr-3">{u.plan || "free"}</td>
                  <td className="pr-3 tabular-nums">{n(u.pack_crawlers)}</td>
                  <td className="pr-3 tabular-nums">{n(u.tests)}</td>
                  <td className="pr-3 tabular-nums">{usd(u.paid_cents)}</td>
                  <td><button className="btn btn-secondary h-9 px-3 text-xs" onClick={() => setOpen(u.id)}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {people && people.total > 25 && (
          <div className="mt-3 flex items-center gap-2 text-sm">
            <button className="btn btn-secondary h-9 px-3" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 25))}>Newer</button>
            <span className="text-muted">{offset + 1}–{Math.min(offset + 25, people.total)} of {n(people.total)}</span>
            <button className="btn btn-secondary h-9 px-3" disabled={offset + 25 >= people.total} onClick={() => setOffset(offset + 25)}>Older</button>
          </div>
        )}
      </section>

      {open && <AccountPanel id={open} onClose={() => setOpen(null)} onChanged={() => { loadStats(); loadPeople(q, offset); }} />}
    </div>
  );
}

function AccountPanel({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const [d, setD] = useState<J | null>(null);
  const [err, setErr] = useState("");
  const [amount, setAmount] = useState("100");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await fetch(`/api/admin/users/${id}`, { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setErr(j.error ?? "Couldn't load.");
    setD(j);
  }, [id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);

  async function grant(sign: 1 | -1) {
    const a = Math.abs(Math.round(Number(amount)));
    if (!a) return setMsg("Type an amount first.");
    setBusy(true); setMsg("");
    const r = await fetch("/api/admin/grant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: id, amount: sign * a, note }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.error ?? "That didn't work.");
    setMsg(`Done. Balance ${n(j.before)} → ${n(j.after)}.`);
    setNote("");
    load(); onChanged();
  }

  const u = d?.user as J | undefined;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60" role="dialog" aria-modal="true" aria-label="Account" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="h-full w-full max-w-xl overflow-y-auto border-l border-line bg-bg p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="t-label">account</p>
            <h2 className="t-h2 mt-1 break-all">{u?.email ?? (err || "Loading…")}</h2>
          </div>
          <button className="btn btn-secondary h-9 px-3" onClick={onClose}>Close</button>
        </div>
        {d && u && (
          <div className="mt-5 space-y-5 text-sm">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
              {([
                ["Joined", new Date(u.created_at).toLocaleString()],
                ["Last sign-in", u.last_sign_in_at ? `${new Date(u.last_sign_in_at).toLocaleString()} (${ago(u.last_sign_in_at)})` : "never"],
                ["Email verified", u.verified ? "yes" : "no"],
                ["Signed up with", (u.providers as string[]).join(", ") || "email"],
                ["Onboarded", u.onboarded ? "yes" : "no"],
                ["Admin", d.profile?.is_admin ? "yes" : "no"],
                ["Plan now", d.plan || "free"],
                ["Paid anything", d.has_paid ? "yes" : "no"],
                ["Extra Crawlers", n(d.profile?.pack_crawlers)],
                ["Bonus tests (old)", n(d.profile?.bonus_tests)],
                ["Tests", `${n(d.tests_total)} · AI cost ${money(d.ai_cost_total)}`],
                ["Analyses", n(d.crawls_total)],
                ["Saved minds", n(d.saved_minds)],
                ["Stripe customer", d.stripe_customer || "none"],
              ] as [string, string][]).map(([k, v]) => (<div key={k} className="contents"><dt className="text-faint">{k}</dt><dd className="break-all">{v}</dd></div>))}
            </dl>

            <div className="card p-4">
              <p className="t-label">Give Crawlers</p>
              <p className="mt-1 text-xs text-muted">Extra Crawlers never expire and give full reports. They don&apos;t unlock Ad Analysis. Every change is logged with your name.</p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Quick amounts">
                {[100, 250, 500, 1000, 5000].map((a) => (
                  <button key={a} type="button" className="chip" aria-pressed={amount === String(a)} onClick={() => setAmount(String(a))}>{n(a)}</button>
                ))}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-[8rem_1fr]">
                <label className="sr-only" htmlFor="g-amt">Amount</label>
                <input id="g-amt" className="field" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))} />
                <label className="sr-only" htmlFor="g-note">Note (why)</label>
                <input id="g-note" className="field" maxLength={200} placeholder="Note, e.g. “friend of Rubin”" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <div className="mt-3 flex gap-2">
                <button className="btn btn-primary h-10 px-5" disabled={busy} aria-busy={busy} onClick={() => grant(1)}>Give</button>
                <button className="btn btn-secondary h-10 px-5" disabled={busy} onClick={() => grant(-1)}>Take back</button>
              </div>
              {msg && <p role="status" className="mt-3 text-sm">{msg}</p>}
            </div>

            <List title="Subscription" rows={d.subscription ? [`${d.subscription.plan_id} · ${d.subscription.status} · renews/ends ${new Date(d.subscription.period_end).toLocaleDateString()}${d.subscription.cancel_at_period_end ? " · cancelling" : ""}`] : []} empty="No subscription." />
            <List title="Payments" rows={(d.payments as J[]).map((p) => `${usd(p.amount_cents)} · ${p.plan_id} · ${new Date(p.paid_at).toLocaleDateString()}`)} empty="No payments." />
            <List title="Purchases" rows={(d.purchases as J[]).map((p) => `${p.plan_id} · ${n(p.crawlers)} Crawlers · ${usd(p.amount_cents)} · ${new Date(p.created_at).toLocaleDateString()}`)} empty="No purchases." />
            <List title="Grants and launch offer" rows={[...(d.launch_grant ? [`launch offer · +${n(d.launch_grant.crawlers)} · ${new Date(d.launch_grant.granted_at).toLocaleDateString()}`] : []), ...(d.grants as J[]).map((g) => `${g.crawlers > 0 ? "+" : ""}${n(g.crawlers)} → ${n(g.balance_after)} · ${g.note ?? "no note"} · by ${g.admin_email ?? "?"} · ${new Date(g.created_at).toLocaleDateString()}`)]} empty="None." />
            <List title="Tests" rows={(d.tests as J[]).map((t) => `${t.url} · ${t.status}${t.score != null ? ` · ${t.score}/${t.total}` : ""}${t.tier ? ` · ${t.tier}` : ""} · ${money(t.cost_usd)} · ${ago(t.created_at)}${t.error ? ` · ${String(t.error).slice(0, 80)}` : ""}`)} empty="No tests yet." />
            <List title="About them (from sign-up)" rows={d.answers ? Object.entries(d.answers as Record<string, unknown>).filter(([, v]) => v).map(([k, v]) => `${k.replace(/_/g, " ")}: ${String(v)}`) : []} empty="Didn't answer." />
          </div>
        )}
      </div>
    </div>
  );
}

function List({ title, rows, empty }: { title: string; rows: string[]; empty: string }) {
  return (
    <div>
      <p className="t-label">{title}</p>
      <ul className="mt-2 space-y-1">{rows.length === 0 ? <li className="text-muted">{empty}</li> : rows.map((r, i) => <li key={i} className="break-words text-muted">{r}</li>)}</ul>
    </div>
  );
}
