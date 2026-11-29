import Link from "next/link";
import LaunchBanner from "@/components/landing/LaunchBanner";
import type { LaunchState } from "@/lib/launch";

export default function OrbitalHero({ launch, starter }: { launch: LaunchState; starter: number }) {
  return (
    <section className="orbital-hero" aria-labelledby="hero-title">
      <div className="orbital-hero-inner">
        <div className="orbital-hero-copy">
          <p className="orbital-label">AI customer simulation</p>
          <h1 id="hero-title">See your site<br />through their eyes.</h1>
          <p className="orbital-lead">
            See who would buy, where customers leave, and what to fix before you launch.
          </p>
          <div id="hero-start" className="orbital-actions">
            <Link href="/onboarding" className="orbital-primary">Start free <span aria-hidden="true">→</span></Link>
            <a href="#report" className="orbital-secondary">Explore a sample <span aria-hidden="true">↓</span></a>
          </div>
          <p className="orbital-allowance">{starter} simulated customers free · No card needed</p>
        </div>
      </div>
      <div className="orbital-hero-foot">
        <LaunchBanner state={launch} />
        <a href="#report" className="orbital-label">Sample findings <span aria-hidden="true">↓</span></a>
      </div>
    </section>
  );
}
