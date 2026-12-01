// /one-pager: a FORWARDABLE one-page summary (2026-12-01, founder's Crawler test: "managers and
// approvers have nothing solid to forward"). What it is, price, security and a sample result, on
// one printable page. Every line must stay TRUE: prices come from plans.ts, the sample from the
// made-up example (labelled), the outside services from legal.ts.
import Link from "next/link";
import PrintButton from "@/components/report/PrintButton";
import { PACKS, PLANS, STARTER_CUSTOMERS } from "@/lib/plans";
import { LEGAL, PROCESSORS } from "@/lib/legal";
import { homeDemo } from "@/lib/homeDemo";

export const metadata = {
  title: "One-page summary",
  description: "Crawler on one page: what it does, what it costs, how your data is handled, and a sample result. Easy to forward or print.",
  alternates: { canonical: "/one-pager" },
};

const n = (x: number) => x.toLocaleString("en-US");

export default function OnePager() {
  const d = homeDemo().sample;
  const plans = PLANS.filter((p) => p.priceUsd > 0);
  const top = d.objections[0];
  const fix = d.fixes[0];
  return (
    <article className="onepager mx-auto max-w-3xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="t-label">Crawler · one-page summary</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Test a launch page on simulated customers before real ones see it.</h1>
        </div>
        <div className="print:hidden">
          <PrintButton label="Print or save as PDF" />
        </div>
      </div>

      <section className="mt-10" aria-labelledby="op-what">
        <h2 id="op-what" className="text-lg font-semibold">
          What it does
        </h2>
        <p className="mt-2 text-muted">
          You paste a website (or upload app screens, or describe an idea). Crawler builds a crowd of simulated customers that matches your audience, sends
          each one through your page, pricing and sign-up, and reports how many would sign up, the main reasons the rest didn&apos;t, and the fixes ranked by
          how many people each could win back. A test takes a few minutes.
        </p>
      </section>

      <section className="mt-8" aria-labelledby="op-price">
        <h2 id="op-price" className="text-lg font-semibold">
          What it costs
        </h2>
        <table className="mt-3 w-full text-left text-sm">
          <caption className="sr-only">Crawler prices</caption>
          <tbody className="divide-y divide-line">
            <tr>
              <th scope="row" className="py-2 font-medium">
                Free test
              </th>
              <td className="py-2 text-muted">{STARTER_CUSTOMERS} simulated customers, once, no card</td>
              <td className="py-2 text-right font-medium">$0</td>
            </tr>
            <tr>
              <th scope="row" className="py-2 font-medium">
                One test, pay once
              </th>
              <td className="py-2 text-muted">{PACKS.map((p) => `${n(p.crawlers)} for $${p.priceUsd}`).join(" · ")} · no renewal</td>
              <td className="py-2 text-right font-medium">from ${PACKS[0].priceUsd}</td>
            </tr>
            {plans.map((p) => (
              <tr key={p.id}>
                <th scope="row" className="py-2 font-medium">
                  {p.name}
                </th>
                <td className="py-2 text-muted">
                  {n(p.customers)} simulated customers a month{p.ads ? " · ad and video tests" : ""} · cancel any time
                </td>
                <td className="py-2 text-right font-medium">${p.priceUsd}/mo</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-8" aria-labelledby="op-safe">
        <h2 id="op-safe" className="text-lg font-semibold">
          Security and your data
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted">
          <li>Crawler only opens public pages you point it at. It never logs in to other people&apos;s sites, never gets past bot checks, and never buys or checks out.</li>
          <li>Your tests are private to your account, enforced by the database itself. A share link shows only the headline numbers, and you can switch it off.</li>
          <li>If you give a test account for your own product, the login is encrypted and erased as soon as the test reads it.</li>
          <li>Payments go through Stripe. Crawler never sees your card number.</li>
          <li>You can delete your account and its tests at any time from Settings.</li>
          <li>
            Outside services that help run Crawler: {[...new Set(PROCESSORS.map((p) => p.name))].join(", ")}. Details in the{" "}
            <Link href="/privacy" className="underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </li>
        </ul>
      </section>

      <section className="mt-8" aria-labelledby="op-sample">
        <h2 id="op-sample" className="text-lg font-semibold">
          Sample result <span className="text-sm font-normal text-faint">(made-up startup, {d.host})</span>
        </h2>
        <div className="card mt-3 grid gap-4 p-5 sm:grid-cols-3">
          <div>
            <p className="t-label">Would sign up</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">
              {d.buy}
              <span className="text-base font-normal text-muted"> of {d.total}</span>
            </p>
          </div>
          {top && (
            <div>
              <p className="t-label">Top reason people left</p>
              <p className="mt-1 font-medium capitalize">{top.category}</p>
              <p className="text-sm text-muted">{top.count} people</p>
            </div>
          )}
          {fix && (
            <div>
              <p className="t-label">First fix</p>
              <p className="mt-1 font-medium">{fix.title}</p>
              <p className="text-sm text-muted">could win back about {fix.winBack}</p>
            </div>
          )}
        </div>
        <p className="mt-2 text-sm text-muted">
          Full sample report:{" "}
          <Link href="/example" className="underline underline-offset-2">
            {LEGAL.domain}/example
          </Link>
        </p>
      </section>

      <section className="mt-8" aria-labelledby="op-limits">
        <h2 id="op-limits" className="text-lg font-semibold">
          What it is not
        </h2>
        <p className="mt-2 text-muted">
          The customers are AI simulations, so the numbers are a strong hint about what to fix, not a guarantee of real sales. How the customers are built and
          how accuracy is measured:{" "}
          <Link href="/science" className="underline underline-offset-2">
            {LEGAL.domain}/science
          </Link>{" "}
          and{" "}
          <Link href="/accuracy" className="underline underline-offset-2">
            {LEGAL.domain}/accuracy
          </Link>
          .
        </p>
      </section>

      <p className="mt-10 border-t border-line pt-4 text-sm text-faint">
        {LEGAL.domain} · {LEGAL.supportEmail}
      </p>
    </article>
  );
}
