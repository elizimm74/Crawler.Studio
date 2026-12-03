// THE HOME PAGE (v11, 2026-11-29: the founder's first-run brief). ONE story, top to bottom:
//   1. Hero (HomeHero.tsx, v12 "professional" pass): centered headline + the address box itself.
//   2. The rehearsal: rockets rehearse the mission; the astronaut photo in a rounded frame with a
//      REAL finding from the sample report floating on it.
//   3. The sample report: "Find the moment you lose them" (outcome + one objection + its fix first).
//   4. Proof: a real founder (Handle Lab), only facts he gave us. No invented findings.
//   5. Pricing straight from src/lib/plans.ts.
//   6. Fair questions.
//   7. The same action as the hero: Test my site.
// Scrolling is NATIVE here: no pinned diagram, no scroll-jacking, nothing hidden until you scroll
// (the old pinned simulation left a blank screen when you flicked past it).
import Link from "next/link";
import HomeHero from "@/components/landing/HomeHero";
import FilmReel from "@/components/landing/FilmReel";
import ReportLab from "@/components/landing/home/ReportLab";
import Faq from "@/components/landing/Faq";
import AsciiMark from "@/components/ascii/AsciiMark";
import AsciiRule from "@/components/ascii/AsciiRule";
import StickyRun from "@/components/landing/StickyRun";
import { homeDemo } from "@/lib/homeDemo";
import { PACKS, PLANS, STARTER_CUSTOMERS } from "@/lib/plans";
import { publishedCaseStudies } from "@/lib/caseStudies";

export const metadata = {
  title: { absolute: "Crawler: find what stops signups before you launch" },
  description:
    "Find what stops signups before you launch. Simulated customers try your site and show who would sign up, why the rest leave and what to fix first. 25 simulated customers free, or pay once from $9.",
  alternates: { canonical: "/" },
};

export default async function Home() {
  const demo = homeDemo();
  const s = demo.sample;
  // only founders with REAL Crawler results go in the proof section (no placeholders)
  const real = publishedCaseStudies().filter((c) => c.crawler);
  const paid = PLANS.filter((pl) => pl.priceUsd > 0);
  const cheapestTest = PACKS[0];
  const top = s.objections[0];

  return (
    <div className="v14 home40 bleed-full">
      {/* ================= 1. HERO ================= */}
      <HomeHero starter={STARTER_CUSTOMERS} />

      {/* ================= 2. THE FILM (v41): frames you scroll through, our own photos + words ================= */}
      <FilmReel finding={top ? { count: top.count, total: s.total, category: top.category, quote: top.example } : null} />

      {/* the film's black-and-white beat, in the real site: guessing vs. a ranked list (2026-12-03) */}
      <section className="home-wide sec40" aria-labelledby="guess-title">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <p className="t-label">you were guessing</p>
            <h2 id="guess-title" className="h2-40 mt-3 text-left">
              Most launches fail. Few find out why.
            </h2>
            <p className="mt-4 max-w-md text-lg text-muted">
              Crawler sends simulated customers through your page and shows the exact reason each one stopped, so you fix the blocker before a real visitor hits it.
            </p>
          </div>
          <div className="card p-6">
            <p className="t-label">sample result · made-up startup</p>
            <p className="mt-3 text-4xl font-semibold tabular-nums">
              {s.buy} <span className="text-lg font-normal text-muted">of {s.total} would sign up</span>
            </p>
            {top && <p className="mt-4 text-base">Biggest blocker: <span className="font-semibold">{top.category}</span> · {top.count} people</p>}
            <p className="mt-6 text-sm font-semibold">✓ {s.fixes.length} fixes ranked by impact</p>
          </div>
        </div>
      </section>

      <AsciiRule label="// 01 · the report" />
      {/* ================= 3. SAMPLE REPORT ================= */}
      <section id="report" className="home-wide scroll-mt-24 pb-16 sm:pb-24" aria-labelledby="report-title">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="report-title" className="h2-40">
            Find the moment you lose them.
          </h2>
          <p className="mt-4 text-lg text-muted">Who would sign up, where the rest hesitated, and the fix that wins the most of them back.</p>
        </div>
        <div className="mt-10">
          <ReportLab data={s} funnel={demo.funnel} />
        </div>
        <p className="mt-6 text-center">
          <Link href="/example" className="link40">
            Open the full sample report →
          </Link>
        </p>
      </section>

      {real.length > 0 && <AsciiRule label="// 02 · founders" />}
      {/* ================= 4. REAL FOUNDERS (facts they gave us only) ================= */}
      {real.length > 0 && (
        <section className="home-wide pb-16 sm:pb-24" aria-labelledby="proof-title">
          <h2 id="proof-title" className="h2-40 text-center">
            Founders test with Crawler.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-lg text-muted">Real founders and their real Crawler results. Nothing here is made up.</p>
          <ul className="mx-auto mt-10 grid max-w-4xl gap-3">
            {real.map((c) => (
              <li key={c.slug}>
                <Link href={`/case-studies/${c.slug}`} className="spot23 group">
                  <span className="spot23-faces" aria-hidden>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.photo.replace(/\.jpg$/, "-thumb.jpg")} alt="" className="spot23-face" width={96} height={96} loading="lazy" decoding="async" />
                    {c.icon && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.icon.replace(/\.jpg$/, "-thumb.jpg")} alt="" className="spot23-icon" width={48} height={48} loading="lazy" decoding="async" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{c.line}</span>
                    <span className="mt-1 block text-sm text-muted">{c.crawler?.found[0]}</span>
                  </span>
                  <span className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium underline underline-offset-4">Read the story →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AsciiRule label="// 03 · pricing" />
      {/* ================= 5. PRICING ================= */}
      <section id="pricing" className="home-wide scroll-mt-24 pb-16 sm:pb-24" aria-labelledby="price-title">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="price-title" className="h2-40">
            Your first test is free.
          </h2>
          <p className="mt-4 text-lg text-muted">Then pay once from ${cheapestTest.priceUsd} with no renewal, or pick a monthly plan for more volume.</p>
        </div>
        <div className="price27 mt-10">
          <div className="price27-free">
            <p className="text-sm font-semibold">Free test</p>
            <p className="mt-1 text-5xl font-semibold tracking-tight">$0</p>
            <p className="mt-3 text-[15px]">
              One simulation with {STARTER_CUSTOMERS} customers on your website, app or idea. No card. See your score and the top reasons people said no.
            </p>
            <Link href="/onboarding" className="btn btn-primary mt-6 h-12 w-full sm:w-auto sm:px-8">
              Test my site
            </Link>
          </div>
          <ul className="price27-paid">
            {/* pay once listed FIRST (2026-12-01): the cheapest way in after the free test */}
            <li className="price27-row">
              <span className="font-semibold">One test</span>
              <span className="text-sm text-muted">pay once, no renewal</span>
              <span className="ml-auto font-semibold tabular-nums">from ${cheapestTest.priceUsd}</span>
            </li>
            {paid.map((pl) => (
              <li key={pl.id} className="price27-row">
                <span className="font-semibold">{pl.name}</span>
                <span className="text-sm text-muted">
                  {pl.customers.toLocaleString("en-US")} customers / month{pl.ads ? " · ads too" : ""}
                </span>
                <span className="ml-auto font-semibold tabular-nums">
                  ${pl.priceUsd}
                  <span className="text-sm font-normal text-faint"> / mo</span>
                </span>
              </li>
            ))}
            <li className="pt-3">
              <Link href="/pricing" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">
                Compare plans →
              </Link>
            </li>
          </ul>
        </div>
      </section>

      <AsciiRule label="// 04 · questions" />
      {/* ================= 6. FAIR QUESTIONS ================= */}
      <section id="faq" className="home-wide scroll-mt-24 pb-16 sm:pb-24">
        <Faq visible={4} />
      </section>

      <AsciiRule />
      {/* ================= 7. THE SAME ACTION AS THE HERO (Rork style: a title and one pill) ================= */}
      <section className="home-wide sec40 text-center" aria-labelledby="final-title">
        {/* the end card: the claw logo "printed" in text characters (founder's video, 04 · The mark) */}
        <span className="mb-6 inline-block" aria-hidden>
          <AsciiMark size={260} />
        </span>
        <h2 id="final-title" className="h2-40">
          Know before you launch.
        </h2>
        <p className="mt-4 text-lg text-muted">{STARTER_CUSTOMERS} simulated customers free · No card needed</p>
        <div id="final-start" className="mt-8 flex justify-center">
          <Link href="/onboarding" className="btn btn-primary h-12 px-8 text-base">
            Test my site
          </Link>
        </div>
      </section>

      <StickyRun />
    </div>
  );
}
