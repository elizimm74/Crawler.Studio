// The launch offer, in one line (home hero + pricing). Text follows the real state from the database:
// before Dec 5 it says when it starts, during launch week it counts the spots left, and once the
// week is over or the spots are gone it disappears (no fake urgency).
import { LAUNCH_OFFER } from "@/lib/plans";
import type { LaunchState } from "@/lib/launch";

// `short`: ONE line for the home hero (2026-11-29 brief); the eligibility rules are behind the link.
export default function LaunchBanner({ state, className = "", short = false }: { state: LaunchState; className?: string; short?: boolean }) {
  if (state.phase === "over" || state.left <= 0) return null;
  const n = LAUNCH_OFFER.freeCustomers.toLocaleString("en-US");
  if (short) {
    return (
      <a href="/pricing#launch" className={`launch-pill launch-short ${className}`}>
        <span className="launch-dot" aria-hidden />
        <span>
          {state.phase === "soon" ? "From Dec 5" : LAUNCH_OFFER.name}: a free {n}-customer test · <span className="underline underline-offset-2">Details</span>
        </span>
      </a>
    );
  }
  return (
    <p className={`launch-pill ${className}`} role="note">
      <span className="launch-dot" aria-hidden />
      <span>
        <strong>{LAUNCH_OFFER.name}{state.phase === "soon" ? " starts Dec 5" : ""}:</strong> the first {LAUNCH_OFFER.spots} signups get a free {n}-customer test
        {state.phase === "on" ? <span className="launch-left"> · {state.left} left</span> : "."}
      </span>
    </p>
  );
}
