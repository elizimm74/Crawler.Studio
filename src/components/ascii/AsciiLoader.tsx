"use client";
// FULL-SCREEN "WALKING IN" LOADER (2026-12-01, founder: "use the top-left of the video as a full screen
// for when analyzing a website"). Little text-character people walk in from the left and disappear
// into a wireframe of your page (or a phone, for app tests) on the right. The labels are true to what
// is happening: the top-left line follows the real checklist, the big % is the same estimate the old
// progress bar showed (it waits at 92% until the real result arrives).
// It's drawn with the tiny engine in ./ascii.ts. Calm motion / reduced motion = one still frame.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { background, blob, fitCanvas, hash, hline, limb, makeGrid, paint, prefersStill, vline, type Grid } from "./ascii";

type Walker = { x: number; speed: number; scale: number; phase: number; lane: number; bright: number };

export default function AsciiLoader({
  host, // shown bottom-left: "VISITING RORK.COM"
  step, // the current checklist line, shown top-left
  stepIndex,
  progress, // 0..1
  seconds,
  kind = "page",
  title,
}: {
  host: string;
  step: string;
  stepIndex: number;
  progress: number;
  seconds: number;
  kind?: "page" | "phone";
  title?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // the animation loop reads the latest progress from here, so it never has to restart
  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    const el = canvas.current;
    if (!mounted || !el) return;
    let raf = 0;
    let g: Grid | null = null;
    let ctx: CanvasRenderingContext2D | null = null;
    let W = 0;
    let H = 0;
    const walkers: Walker[] = [];
    const still = prefersStill();

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      const font = W < 640 ? 8 : 10;
      ctx = fitCanvas(el, W, H, font);
      g = makeGrid(W, H, font * 0.62, font * 1.45);
      walkers.length = 0;
      const n = W < 640 ? 9 : 16;
      for (let i = 0; i < n; i++) walkers.push(spawn(i, W, true));
    };
    // a walker starts somewhere left of the page and walks right
    const spawn = (i: number, w: number, anywhere: boolean): Walker => ({
      x: anywhere ? hash(i * 3.1) * w * 0.5 - w * 0.05 : -40 - hash(i + performance.now()) * 120,
      speed: 26 + hash(i * 7.7 + performance.now()) * 30,
      scale: 0.7 + hash(i * 1.9) * 0.55,
      phase: hash(i * 5.3) * 6.28,
      lane: hash(i * 9.1 + performance.now()),
      bright: 0.55 + hash(i * 2.2) * 0.45,
    });

    let last = performance.now();
    const frame = (now: number) => {
      if (!g || !ctx) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      background(g, t);

      // the page (or phone) on the right
      const phone = kind === "phone";
      const pw = phone ? Math.min(W * 0.2, 220) : Math.min(W * 0.34, 520);
      const ph = phone ? pw * 2 : Math.min(H * 0.6, pw * 0.75);
      const px = W < 640 ? W * 0.55 : W * 0.6;
      const py = H * 0.5 - ph / 2;
      const floor = py + ph * 0.92;
      // outline
      hline(g, px, px + pw, py, 0.55, "=");
      hline(g, px, px + pw, py + ph, 0.55, "=");
      vline(g, px, py, py + ph, 0.55, ":");
      vline(g, px + pw, py, py + ph, 0.55, ":");
      const progress = progressRef.current;
      // the inside: a headline, a few lines and a button, "read" top to bottom as progress grows
      const rowsInside = phone ? [0.12, 0.2, 0.32, 0.38, 0.44, 0.6, 0.66] : [0.14, 0.24, 0.4, 0.48, 0.56];
      rowsInside.forEach((f, k) => {
        const read = progress > f * 0.95;
        const len = (k === 0 ? 0.75 : 0.45 + hash(k * 4.4) * 0.35) * (pw - 40);
        hline(g!, px + 20, px + 20 + len, py + ph * f, read ? 0.7 : 0.22, k === 0 ? "<" : "+");
      });
      hline(g, px + 20, px + 20 + pw * 0.3, py + ph * 0.8, progress > 0.8 ? 0.95 : 0.35, "&");
      // a scan line moving down the page
      if (!still) hline(g, px + 4, px + pw - 4, py + ((t * 0.25) % 1) * ph, 0.4, "-");

      // the walkers
      for (let i = 0; i < walkers.length; i++) {
        const w = walkers[i];
        if (!still) {
          w.x += w.speed * dt;
          w.phase += dt * (w.speed / 9);
        }
        const h = (W < 640 ? 70 : 120) * w.scale;
        const base = floor - (1 - w.lane) * H * 0.18;
        // walked into the page: fade out at its left edge and start again from the left
        const into = w.x - px;
        if (into > 30) {
          walkers[i] = spawn(i, W, false);
          continue;
        }
        const fade = into > -40 ? Math.max(0, 1 - (into + 40) / 70) : 1;
        drawPerson(g, w.x, base, h, w.phase, w.bright * fade);
      }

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
  }, [mounted, kind]);

  if (!mounted) return null;
  const pct = Math.round(progress * 100);
  return createPortal(
    <div className="ascii-stage" role="status" aria-live="polite">
      <canvas ref={canvas} className="ascii-canvas" aria-hidden />
      <div className="ascii-scan" aria-hidden />
      <p className="ascii-tl">
        {String(stepIndex + 1).padStart(2, "0")} · {step}
      </p>
      <p className="ascii-tr">{seconds}s</p>
      <p className="ascii-bl">
        VISITING <b>{host}</b>
      </p>
      <p className="ascii-br">
        <b>{pct}%</b> <span>read</span>
      </p>
      <span className="sr-only">
        {title ?? `Reading ${host}`}: {step}. About {pct}% done.
      </span>
    </div>,
    document.body,
  );
}

// one walking person, drawn from blobs: head, body, swinging arms and legs
function drawPerson(g: Grid, x: number, base: number, h: number, phase: number, a: number) {
  if (a <= 0.02) return;
  const s = Math.sin(phase);
  const bob = Math.abs(Math.cos(phase)) * h * 0.03;
  const hip = base - h * 0.45 - bob;
  const neck = base - h * 0.8 - bob;
  const w = h * 0.07;
  blob(g, x, base - h * 0.9 - bob, h * 0.085, h * 0.085, a); // head
  limb(g, x, neck, x, hip, w * 1.2, a * 0.95); // body
  limb(g, x, neck + h * 0.05, x + s * h * 0.18, neck + h * 0.32, w * 0.75, a * 0.8); // arms
  limb(g, x, neck + h * 0.05, x - s * h * 0.18, neck + h * 0.32, w * 0.75, a * 0.7);
  limb(g, x, hip, x + s * h * 0.2, base, w * 0.9, a * 0.9); // legs
  limb(g, x, hip, x - s * h * 0.2, base, w * 0.9, a * 0.8);
}
