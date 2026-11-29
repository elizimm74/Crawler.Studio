"use client";
// PHONES ONLY: a "Start" bar at the bottom of the screen, within thumb reach.
// It appears once the hero's Start button has scrolled out of view and hides again while the final
// Start button (bottom of the page) is visible, so there's never two of them on screen.
// It is rendered straight into <body> (a "portal"): inside <main>, the page's entrance animation
// would trap position:fixed and the bar would never reach the bottom of the screen.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export default function StickyRun() {
  const [show, setShow] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
    const hero = document.getElementById("hero-start");
    const final = document.getElementById("final-start");
    if (!hero) return;
    let heroGone = false;
    let finalHere = false;
    const update = () => setShow(heroGone && !finalHere);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === hero) heroGone = !e.isIntersecting && e.boundingClientRect.top < 0;
        if (e.target === final) finalHere = e.isIntersecting;
      }
      update();
    });
    io.observe(hero);
    if (final) io.observe(final);
    return () => io.disconnect();
  }, []);

  if (!ready) return null;
  return createPortal(
    <div className="sticky-run md:hidden" data-show={show ? "1" : undefined} aria-hidden={!show}>
      <a href="/onboarding" tabIndex={show ? 0 : -1} className="btn btn-primary h-14 w-full text-base">
        Test my site
      </a>
    </div>,
    document.body,
  );
}
