"use client";
// HOME HERO v12 (2026-11-29, founder: "look more professional, like Wispr Flow, Rork and other startups").
// Built the way those sites do it: centered, one short headline, one grey line, and the PRODUCT'S OWN
// INPUT as the main thing on screen (Rork's "An app that..." box). You paste your address right here;
// it goes to /onboarding?url=... (signed-out visitors sign up first and the address travels with them).
// Under the box: what else you can test (chips) and two small next-step cards.
// Everything here is true: the free test is 25 simulated customers and needs no card.
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AsciiMark from "@/components/ascii/AsciiMark";
import { PACKS } from "@/lib/plans";

const ONE_TEST = PACKS[0].priceUsd; // the pay-once price shown next to the free test

const KINDS = [
  { label: "Website", href: null, icon: "M3 5h18v14H3zM3 9h18" },
  { label: "Mobile app", href: "/onboarding?kind=app", icon: "M8 3h8v18H8zM11 18h2" },
  { label: "Idea", href: "/onboarding?kind=idea", icon: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" },
  { label: "Video or ad", href: "/onboarding?kind=video", icon: "M4 6h12v12H4zM16 10l4-2v8l-4-2" },
];

const Ico = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

export default function HomeHero({ starter }: { starter: number }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const v = url.trim();
    setBusy(true);
    router.push(v ? `/onboarding?url=${encodeURIComponent(v)}` : "/onboarding");
  };

  return (
    <div className="hero41 hero45 bleed-full">
      {/* v45 (founder: "the very first page should not be seen when you scroll... choose a new design"): the old
          full-screen astronaut photo is gone. The opening is now pure type on black with a faint dot grid, so
          nothing of it lingers behind the next sections. The photos live in the story frames below. */}
      <div className="hero45-grid" aria-hidden />
    <section className="hero40 home-wide" aria-labelledby="hero-title">
      {/* the claw logo in text characters (founder's "loading ideas" video) */}
      <div className="mx-auto mb-2 w-fit" aria-hidden>
        <AsciiMark size={150} grid={false} />
      </div>
      <h1 id="hero-title" className="h40-title h41-title mono-glow">
        {/* 2026-12-02: the first line says what Crawler DOES (it used to be a question) */}
        Find what stops signups before you launch.<span className="cursor" aria-hidden />
      </h1>
      <p className="h40-lead subtitle">
        Simulated customers try your site and tell you who would sign up, why the rest leave, and what to fix first. Try it free, or pay once from ${ONE_TEST}.
      </p>

      {/* the product's own input, front and centre */}
      <form id="hero-start" onSubmit={go} className="h40-box" aria-label="Test your website">
        <label htmlFor="hero-url" className="sr-only">
          Your website address
        </label>
        <input
          id="hero-url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste your website, e.g. yoursite.com"
          inputMode="url"
          autoComplete="url"
          className="h40-input"
        />
        <div className="flex items-center justify-between gap-3">
          <p className="hidden text-xs text-faint sm:block">
            {starter} customers free · <Link href="/pricing#pay-per-analysis" className="underline underline-offset-2">or one test from ${ONE_TEST}, no renewal</Link>
          </p>
          <button type="submit" disabled={busy} aria-busy={busy} className="btn btn-primary ml-auto h-11 px-6 text-sm">
            Test my site
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>
        </div>
      </form>
      <p className="mt-3 text-xs text-faint sm:hidden">
        {starter} customers free · <Link href="/pricing#pay-per-analysis" className="underline underline-offset-2">or one test from ${ONE_TEST}, no renewal</Link>
      </p>

      {/* what else you can test (Rork's iPhone / Android / Web row) */}
      <div className="h40-kinds" role="group" aria-label="What you can test">
        {KINDS.map((k) =>
          k.href ? (
            <Link key={k.label} href={k.href} className="h40-kind">
              <Ico d={k.icon} /> {k.label}
            </Link>
          ) : (
            <label key={k.label} htmlFor="hero-url" className="h40-kind is-on">
              <Ico d={k.icon} /> {k.label}
            </label>
          ),
        )}
      </div>

      {/* two quiet next steps */}
      <div className="h40-cards">
        <a href="#report" className="h40-card">
          <span className="h40-card-ico" aria-hidden>
            <Ico d="M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-fg">See a sample report</span>
            <span className="block text-sm text-muted">What 100 simulated customers said about a made-up meal planner</span>
          </span>
          <span className="text-faint" aria-hidden>
            ↓
          </span>
        </a>
        <Link href="/science" className="h40-card">
          <span className="h40-card-ico" aria-hidden>
            <Ico d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-fg">How the customers think</span>
            <span className="block text-sm text-muted">The research behind them, and what they can&apos;t tell you</span>
          </span>
          <span className="text-faint" aria-hidden>
            ↗
          </span>
        </Link>
      </div>
    </section>
    </div>
  );
}
