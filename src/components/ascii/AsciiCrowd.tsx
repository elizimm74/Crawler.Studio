"use client";
// THE LIVE RUN SCREEN (2026-12-01, founder: "the walking animation should be for this step and actually
// show 1000 people walking into it"). Full screen, drawn in text characters like AsciiLoader:
// one little person per simulated customer walks in from the left and disappears into your page
// (or a phone, for app and video tests).
//
// It is tied to the REAL progress from the worker, not a timer:
//  - exactly `total` people walk in over the whole test (100, 250, 1,000...), never more;
//  - a person may only step inside once a real answer has come back for them. If the worker is
//    slow, a crowd waits at the door; when a batch of answers lands, they hurry in;
//  - the big number bottom-right is the worker's real `done` count.
// Calm motion / reduced motion: one still frame (the numbers still update).
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { background, drawPerson, fitCanvas, hash, hline, makeGrid, paint, prefersStill, vline, type Grid } from "./ascii";

type Walker = { id: number; x: number; speed: number; scale: number; phase: number; lane: number; bright: number; wait: number; entered?: boolean };
export type CrowdStep = { label: string; state: "done" | "now" | "next" };

export default function AsciiCrowd({
  done,
  total,
  host, // "URGR.APP", "YOUR APP"...
  steps, // the real stages of a test
  seconds,
  phone = false,
  noun = "customers",
}: {
  done: number;
  total: number;
  host: string;
  steps: CrowdStep[];
  seconds: number;
  phone?: boolean;
  noun?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // the loop reads the newest numbers from here, so it never restarts
  const live = useRef({ done, total });
  useEffect(() => {
    live.current = { done, total };
  }, [done, total]);

  useEffect(() => {
    const el = canvas.current;
    if (!mounted || !el) return;
    let raf = 0;
    let g: Grid | null = null;
    let ctx: CanvasRenderingContext2D | null = null;
    let W = 0;
    let H = 0;
    const still = prefersStill();
    const walkers: Walker[] = [];
    let spawned = 0; // people who have started walking (never more than total)
    let inside = 0; // people who have walked in (never more than the REAL done count)
    let maxOnScreen = 60;

    const spawn = (scatter: boolean): Walker => {
      const id = spawned++;
      return {
        id,
        // at the start, spread the first people across the left side so the screen isn't empty
        x: scatter ? hash(id * 3.1) * W * 0.5 - 30 : -30 - hash(id * 1.7) * 160,
        speed: 34 + hash(id * 7.7) * 34,
        scale: 1, // size comes from depth (lane), see below
        phase: hash(id * 5.3) * 6.28,
        lane: hash(id * 9.1),
        bright: 0.85 + hash(id * 2.2) * 0.15,
        wait: hash(id * 4.4), // where in the waiting crowd they stand
      };
    };

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      const font = W < 640 ? 7 : 9;
      ctx = fitCanvas(el, W, H, font);
      g = makeGrid(W, H, font * 0.62, font * 1.45);
      maxOnScreen = W < 640 ? 22 : 44;
      if (!walkers.length) {
        // people already inside (e.g. the page was reloaded mid-test) don't walk again
        inside = Math.min(live.current.done, live.current.total);
        spawned = inside;
        const first = Math.min(maxOnScreen, live.current.total - spawned);
        for (let i = 0; i < first; i++) walkers.push(spawn(true));
      }
    };

    let last = performance.now();
    const frame = (now: number) => {
      if (!g || !ctx) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const { done: realDone, total: realTotal } = live.current;
      background(g, t);

      // the page (or phone) they're walking into
      const pw = phone ? Math.min(W * 0.2, 210) : Math.min(W * 0.32, 500);
      const ph = phone ? pw * 2 : Math.min(H * 0.56, pw * 0.75);
      const px = W < 640 ? W * 0.58 : W * 0.62;
      const py = H * 0.5 - ph / 2;
      const floor = py + ph * 0.95;
      hline(g, px, px + pw, py, 0.55, "=");
      hline(g, px, px + pw, py + ph, 0.55, "=");
      vline(g, px, py, py + ph, 0.55, ":");
      vline(g, px + pw, py, py + ph, 0.55, ":");
      // the page fills up as people arrive
      const share = realTotal ? inside / realTotal : 0;
      [0.14, 0.24, 0.38, 0.46, 0.54, 0.7].forEach((f, k) => {
        const len = (k === 0 ? 0.75 : 0.4 + hash(k * 4.4) * 0.4) * (pw - 36);
        hline(g!, px + 18, px + 18 + len, py + ph * f, share > f * 0.9 ? 0.75 : 0.22, k === 0 ? "<" : "+");
      });
      // the door, low on the left edge, glows while people are let in
      const doorOpen = inside < realDone;
      vline(g, px, floor - 60, floor, doorOpen ? 0.95 : 0.4, "|");
      if (!still) hline(g, px + 4, px + pw - 4, py + ((t * 0.22) % 1) * ph, 0.35, "-");

      // the backlog: answers that are back but whose person hasn't walked in yet -> they hurry
      const backlog = Math.max(0, realDone - inside);
      const hurry = 1 + Math.min(5, backlog / 25);

      // depth: lane 0 = far back (small, dim, higher up), lane 1 = up front (big, bright).
      // Drawn back to front so the front people sit on top of the crowd.
      walkers.sort((a, b) => a.lane - b.lane);
      const pending: [number, number, number, number, number][] = [];
      for (let i = walkers.length - 1; i >= 0; i--) {
        const w = walkers[i];
        const depth = 0.3 + w.lane * 0.7;
        const h = (W < 640 ? 90 : 120) * depth;
        const base = floor - (1 - w.lane) * H * 0.3;
        // closed door: wait in a loose crowd in front of the page
        const stopAt = px - 46 - w.wait * Math.min(220, W * 0.18); // queue well in front of the page, not on its edge
        const blocked = inside >= realDone;
        if (!still) {
          const v = w.speed * (blocked ? 1 : hurry);
          const next = w.x + v * dt;
          if (blocked && !w.entered && next > stopAt) {
            w.x = Math.max(w.x, Math.min(next, stopAt)); // stand still at the crowd
          } else {
            w.x = next;
            w.phase += dt * (v / 10);
          }
        }
        // through the door = one more person inside (only ever up to the REAL done count).
        // They KEEP WALKING across the page, shrinking and fading, and only then disappear.
        const into = w.x - px;
        if (!w.entered && into > 8 && inside < realDone) {
          inside++;
          w.entered = true;
        }
        if (w.entered && into > pw * 0.7) {
          walkers.splice(i, 1);
          continue;
        }
        const along = w.entered ? Math.max(0, into / (pw * 0.7)) : 0;
        const fade = w.entered ? 1 - along * 0.9 : 1;
        pending.push([w.x, base, h * (1 - along * 0.35), w.phase, w.bright * depth * fade]);
      }
      for (let k = pending.length - 1; k >= 0; k--) drawPerson(g, ...pending[k]);
      pending.length = 0;
      // keep people coming until everyone in the test has started walking
      while (walkers.length < maxOnScreen && spawned < realTotal) walkers.push(spawn(false));

      paint(ctx, g, t);
      if (!still) raf = requestAnimationFrame(frame);
    };

    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [mounted, phone]);

  if (!mounted) return null;
  const now = steps.find((s) => s.state === "now") ?? steps[0];
  const at = Math.max(0, steps.indexOf(now));
  return createPortal(
    <div className="ascii-stage" role="status" aria-live="polite">
      <canvas ref={canvas} className="ascii-canvas" aria-hidden />
      <div className="ascii-scan" aria-hidden />
      <div className="ascii-tl">
        <p className="ascii-now">
          {String(at + 1).padStart(2, "0")} · {now?.label}
        </p>
        <ol className="ascii-steps">
          {steps.map((s, k) => (
            <li key={s.label} data-state={s.state}>
              {String(k + 1).padStart(2, "0")} {s.label}
            </li>
          ))}
        </ol>
      </div>
      <p className="ascii-tr">{seconds}s</p>
      <p className="ascii-bl">
        VISITING <b>{host}</b>
      </p>
      <p className="ascii-br">
        <b>{done.toLocaleString("en-US")}</b> <span>/ {total.toLocaleString("en-US")} {noun} inside</span>
      </p>
      <span className="sr-only">
        {now?.label}. {done} of {total} {noun} done.
      </span>
    </div>,
    document.body,
  );
}
