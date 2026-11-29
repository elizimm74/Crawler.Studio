import Link from "next/link";
import { LAUNCH_OFFER } from "@/lib/plans";
import type { LaunchState } from "@/lib/launch";

export default function OrbitalHero({ launch, starter }: { launch: LaunchState; starter: number }) {
  return (
    <section className="orbital-hero" aria-labelledby="hero-title">
      <div className="orbital-hero-inner">
        <div className="orbital-hero-copy">
          <p className="orbital-label">AI customer simulation</p>
          <h1 id="hero-title">What happens <br />after you launch?</h1>
          <p className="orbital-lead">
            Send simulated customers through your site. See who would buy, where they hesitate, and what to fix before launch.
          </p>
          <div id="hero-start" className="orbital-actions">
            <Link href="/onboarding" className="orbital-primary">Test my site <span aria-hidden="true">→</span></Link>
            <a href="#report" className="orbital-secondary">See a sample report <span aria-hidden="true">↓</span></a>
          </div>
          <p className="orbital-allowance">{starter} simulated customers free · No card needed</p>
        </div>
      </div>
      <div className="orbital-hero-foot">
        {launch.phase !== "over" && launch.left > 0 && (
          <Link href="/pricing" className="rehearsal-offer">
            {launch.phase === "soon" ? `Launch offer starts ${new Date(LAUNCH_OFFER.start).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" })}` : "Launch offer available"} · See eligibility →
          </Link>
        )}
        <a href="#report" className="orbital-label">Sample findings <span aria-hidden="true">↓</span></a>
      </div>
    </section>
  );
}
