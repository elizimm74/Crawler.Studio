"use client";
// THE LOGO IN TEXT CHARACTERS (2026-12-01, founder: "the logo is sick, more of this design"): the three
// claw scratches from Mark.tsx, rebuilt out of ". : % $ # @" characters that shimmer slightly, with a
// faint character grid around them. Same shapes as the real logo (SCRATCH_PATHS), just "printed" in text.
import { useEffect, useRef } from "react";
import { SCRATCH_PATHS, SCRATCH_VIEWBOX } from "@/components/Mark";
import { background, fitCanvas, makeGrid, paint, prefersStill } from "./ascii";

export default function AsciiMark({ size = 320, className = "", grid = true }: { size?: number; className?: string; grid?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const font = size < 200 ? 7 : 9;
    const ctx = fitCanvas(el, size, size, font);
    if (!ctx) return;
    const g = makeGrid(size, size, font * 0.62, font * 1.45);

    // rasterise the logo once at grid resolution: how much of each cell is covered by a scratch
    const [vx, vy, vw] = SCRATCH_VIEWBOX.split(" ").map(Number);
    const off = document.createElement("canvas");
    off.width = g.cols;
    off.height = g.rows;
    const o = off.getContext("2d");
    if (!o) return;
    o.scale(g.cols / vw, g.rows / vw);
    o.translate(-vx, -vy);
    o.translate(92, 115); // the logo's 16deg tilt (SCRATCH_TRANSFORM)
    o.rotate((16 * Math.PI) / 180);
    o.translate(-92, -115);
    o.fillStyle = "#fff";
    for (const d of SCRATCH_PATHS) o.fill(new Path2D(d));
    const cover = o.getImageData(0, 0, g.cols, g.rows).data;

    const still = prefersStill();
    let raf = 0;
    const frame = (now: number) => {
      const t = now / 1000;
      if (grid) background(g, t);
      else {
        g.v.fill(0);
        g.c.fill(0);
      }
      for (let i = 0; i < g.cols * g.rows; i++) {
        const a = cover[i * 4 + 3] / 255;
        if (a > 0.05) g.v[i] = Math.max(g.v[i], 0.35 + a * 0.65);
      }
      paint(ctx, g, t, grid);
      if (!still) raf = window.setTimeout(() => requestAnimationFrame(frame), 90) as unknown as number;
    };
    requestAnimationFrame(frame);
    return () => clearTimeout(raf);
  }, [size, grid]);
  return <canvas ref={ref} className={`ascii-mark ${className}`} role="img" aria-label="Crawler logo" />;
}
