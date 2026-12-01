"use client";
// The "we're reading it" screen, shared by website and app tests.
// Since 2026-12-01 it's the full-screen ASCII scene (src/components/ascii/AsciiLoader.tsx).
import { useEffect, useState } from "react";
import AsciiLoader from "./ascii/AsciiLoader";

export default function Working({
  label, // small line on top, e.g. "rork.com"
  title, // read aloud by screen readers via the loader's status line
  lines, // the checklist, lit up one by one
  expectSeconds = 25, // how long it usually takes (the bar is an estimate)
  kind = "page", // "phone" for app and game screenshots
}: {
  label: string;
  title: string;
  lines: string[];
  expectSeconds?: number;
  kind?: "page" | "phone";
}) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  // Eases toward 92% and waits there until the real result arrives.
  const progress = Math.min(0.92, 1 - Math.exp(-seconds / (expectSeconds * 0.6)));
  const active = Math.min(lines.length - 1, Math.floor((seconds / expectSeconds) * lines.length));

  // 2026-12-01: the whole screen is the ASCII "walking in" scene (founder's video); the labels on it
  // follow this same checklist and estimate. The old two-column checklist + ScanPage was replaced.
  return (
    <AsciiLoader
      host={label.replace(/^reading\s+/i, "").toUpperCase()}
      step={lines[active]}
      stepIndex={active}
      progress={progress}
      seconds={seconds}
      kind={kind}
      title={title}
    />
  );
}
