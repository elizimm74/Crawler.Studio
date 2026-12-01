"use client";
// Scroll effect for the film photos (founder: "when you scroll, make the images wider and then round them off").
// Each `.grow41` photo starts narrow with square corners as it enters the bottom of the screen, then
// widens, and its corners round off as you scroll it up to the middle. We only set one CSS number
// (--g, 0 to 1) on each photo; the look itself is in globals.css ("v44"). With reduced motion,
// "Calmer motion", or no JS, --g stays at its default of 1 = the finished wide, rounded picture.
import { useEffect } from "react";

export default function ScrollGrow() {
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-calm");
    if (calm) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>(".grow41"));
    if (!els.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        // 0 when the top edge is at the bottom of the screen, 1 once it has risen 60% of the screen
        const g = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.6)));
        el.style.setProperty("--g", g.toFixed(3));
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
