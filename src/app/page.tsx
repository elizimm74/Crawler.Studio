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
import ReportLab from "@/components/landing/home/ReportLab";
import Faq from "@/components/landing/Faq";
import StickyRun from "@/components/landing/StickyRun";
import { homeDemo } from "@/lib/homeDemo";
import { PACKS, PLANS, STARTER_CUSTOMERS } from "@/lib/plans";
import { launchState } from "@/lib/launch";
import { publishedCaseStudies } from "@/lib/caseStudies";

export const metadata = {
  title: { absolute: "Crawler: rehearse your launch with simulated customers" },
  description:
    "What happens after you launch? Send simulated customers through your site: see who would buy, where they hesitate and what to fix first. 25 simulated customers free, no card.",
  alternates: { canonical: "/" },
};

export default async function Home() {
  const demo = homeDemo();
  const s = demo.sample;
  const real = publishedCaseStudies();
  const launch = await launchState();
  const paid = PLANS.filter((pl) => pl.priceUsd > 0);
  const cheapestTest = PACKS[0];
  const top = s.objections[0];

  return (
    <div className="v14 home40 bleed-full">
      {/* ================= 1. HERO ================= */}
      <HomeHero launch={launch} starter={STARTER_CUSTOMERS} />

      {/* ================= 2. THE REHEARSAL: the astronaut in a rounded frame (Wispr style) ================= */}
      <section className="home-wide sec40" aria-labelledby="rehearse-title">
        <h2 id="rehearse-title" className="h2-40 mx-auto max-w-3xl text-center">
          Before a rocket flies, its team rehearses the mission.{" "}
          <span className="text-muted">Before your site goes live, rehearse the customer journey.</span>
        </h2>
        <div className="photo40 mt-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/astronaut-wide.webp" alt="" aria-hidden className="photo40-img" loading="lazy" decoding="async" />
          {/* a REAL finding from the sample report, floating over the picture */}
          {top && (
            <a href="#report" className="photo40-chip">
              <span className="r39-kicker">From the sample report</span>
              <span className="mt-1.5 block font-medium">
                {top.count} of {s.total} simulated customers hesitated at <span className="lowercase">{top.category}</span>.
              </span>
              {top.example && <span className="mt-1 block text-sm text-muted">&ldquo;{top.example}&rdquo;</span>}
            </a>
          )}
        </div>
      </section>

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

      {/* ================= 4. A REAL FOUNDER (facts he gave us only) ================= */}
      {real.slice(0, 1).map((c) => (
        <section key={c.slug} className="home-wide pb-16 sm:pb-24" aria-labelledby="proof-title">
          <h2 className="h2-40 text-center">Founders test with Crawler.</h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-lg text-muted">A real founder, in his own words. We only publish results he has checked.</p>
          <Link href={`/case-studies/${c.slug}`} className="spot23 group mx-auto mt-10 max-w-4xl">
            <span className="spot23-faces" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.photo.replace(/\.jpg$/, "-thumb.jpg")} alt="" className="spot23-face" width={96} height={96} loading="lazy" decoding="async" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.icon.replace(/\.jpg$/, "-thumb.jpg")} alt="" className="spot23-icon" width={48} height={48} loading="lazy" decoding="async" />
            </span>
            <span className="min-w-0 flex-1">
              <span id="proof-title" className="block text-xl font-semibold leading-snug tracking-tight sm:text-2xl">
                {c.founder}, {c.age}, ran {c.product}&apos;s onboarding and paywall through Crawler.
              </span>
              <span className="mt-1 block text-sm text-muted">
                {c.crawler ? c.crawler.found[0] : "His results are being written up. We only publish findings he has checked."}
              </span>
            </span>
            <span className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium underline underline-offset-4">Read his story →</span>
          </Link>
        </section>
      ))}

      {/* ================= 5. PRICING ================= */}
      <section id="pricing" className="home-wide scroll-mt-24 pb-16 sm:pb-24" aria-labelledby="price-title">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="price-title" className="h2-40">
            Your first test is free.
          </h2>
          <p className="mt-4 text-lg text-muted">Then a monthly plan, or pay once for a single test.</p>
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
            <li className="price27-row">
              <span className="font-semibold">One test</span>
              <span className="text-sm text-muted">pay once, no subscription</span>
              <span className="ml-auto font-semibold tabular-nums">from ${cheapestTest.priceUsd}</span>
            </li>
            <li className="pt-3">
              <Link href="/pricing" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">
                Compare plans →
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {/* ================= 6. FAIR QUESTIONS ================= */}
      <section className="home-wide pb-16 sm:pb-24">
        <Faq visible={4} />
      </section>

      {/* ================= 7. THE SAME ACTION AS THE HERO (Rork style: a title and one pill) ================= */}
      <section className="home-wide sec40 text-center" aria-labelledby="final-title">
        <h2 id="final-title" className="h2-40">
          Rehearse your launch.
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
