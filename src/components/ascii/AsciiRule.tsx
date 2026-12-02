"use client";
// An ASCII DIVIDER between sections (2026-12-02, "ASCII design everywhere"): one line of
// characters that types itself across the first time it scrolls into view, with an optional
// label in the middle ("// how it works"). Decorative: screen readers skip it.
import { useEffect, useRef, useState } from "react";

// a fixed pattern (no randomness, so the server and browser draw the same thing)
const PATTERN = "-- . -- : == -- . ---- : -- = . -- ::: -- . == -- : - -- . ";

export default function AsciiRule({ label }: { label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setOn(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const line = PATTERN.repeat(6);
  return (
    <div ref={ref} className={`ascii-rule home-wide ${on ? "is-on" : ""}`} aria-hidden>
      <span className="ascii-rule-line">{line}</span>
      {label && <span className="ascii-rule-label">{label}</span>}
      <span className="ascii-rule-line">{line}</span>
    </div>
  );
}
