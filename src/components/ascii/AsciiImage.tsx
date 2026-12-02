"use client";
// A PHOTO DRAWN IN TEXT CHARACTERS (2026-12-02, founder: "ASCII design everywhere!").
// The photo is shrunk to one pixel per character cell; each cell's brightness picks a character
// (". - :" for dark, "% $ # @" for bright, see RAMP in ./ascii.ts) and its grey. It fills its frame
// like `object-fit: cover`, follows the frame's size (the home photos widen as you scroll), and
// fades in row by row the first time it's on screen.
// The normal <img> stays underneath for no-JS, search engines and if the drawing fails.
// Calm motion / reduced motion: drawn once, no shimmer.
import { useEffect, useRef } from "react";
import { fitCanvas, makeGrid, paint, prefersStill, type Grid } from "./ascii";

export default function AsciiImage({ src, pos = "50% 50%", font = 9, contrast = 1.25 }: { src: string; pos?: string; font?: number; contrast?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const wrap = box.current;
    if (!el || !wrap) return;
    let raf = 0;
    let timer = 0;
    let lum: Float32Array | null = null;
    let g: Grid | null = null;
    let ctx: CanvasRenderingContext2D | null = null;
    let revealed = 0; // rows shown so far (the row-by-row entrance)
    let seen = false;
    const still = prefersStill();
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    const [px, py] = pos.split(" ").map((v) => parseFloat(v) / 100);

    // sample the photo at one pixel per character cell, cropped like object-fit: cover
    const sample = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (!w || !h || !img.naturalWidth) return;
      const f = w < 640 ? Math.max(6, font - 2) : font;
      ctx = fitCanvas(el, w, h, f);
      g = makeGrid(w, h, f * 0.62, f * 1.45);
      const off = document.createElement("canvas");
      off.width = g.cols;
      off.height = g.rows;
      const o = off.getContext("2d", { willReadFrequently: true });
      if (!o) return;
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const sw = w / scale;
      const sh = h / scale;
      const sx = (img.naturalWidth - sw) * (Number.isFinite(px) ? px : 0.5);
      const sy = (img.naturalHeight - sh) * (Number.isFinite(py) ? py : 0.5);
      o.drawImage(img, sx, sy, sw, sh, 0, 0, g.cols, g.rows);
      const data = o.getImageData(0, 0, g.cols, g.rows).data;
      lum = new Float32Array(g.cols * g.rows);
      for (let i = 0; i < lum.length; i++) {
        const l = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255;
        const c = Math.max(0, Math.min(1, (l - 0.5) * contrast + 0.5)); // a little extra contrast reads better as text
        lum[i] = Math.pow(c, 1.5) * 0.66; // soften the brights: a white sky becomes light texture, not a wall of "@"
      }
      wrap.dataset.ascii = "on"; // hides the plain <img> underneath
      draw(performance.now());
    };

    const draw = (now: number) => {
      if (!g || !ctx || !lum) return;
      const rows = still ? g.rows : Math.min(g.rows, revealed);
      for (let r = 0; r < g.rows; r++) {
        for (let k = 0; k < g.cols; k++) {
          const i = r * g.cols + k;
          g.v[i] = r < rows ? lum[i] : 0;
          g.c[i] = 0;
        }
      }
      paint(ctx, g, now / 1000);
    };

    // the entrance (rows appear top to bottom) and a slow shimmer while on screen
    const tick = (now: number) => {
      if (!g) return;
      if (revealed < g.rows) {
        revealed += Math.max(1, Math.ceil(g.rows / 40));
        draw(now);
        raf = requestAnimationFrame(tick);
      } else {
        draw(now);
        timer = window.setTimeout(() => (raf = requestAnimationFrame(tick)), 140);
      }
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !seen) {
          seen = true;
          if (!still) raf = requestAnimationFrame(tick);
        }
        if (!e.isIntersecting && seen && !still) {
          cancelAnimationFrame(raf);
          clearTimeout(timer);
        } else if (e.isIntersecting && seen && !still && g && revealed >= g.rows) {
          raf = requestAnimationFrame(tick);
        }
      },
      { rootMargin: "100px" },
    );

    img.onload = () => {
      sample();
      io.observe(wrap);
    };
    // the frame widens while you scroll: redraw at most ~8 times a second, not on every pixel
    let pending = 0;
    const ro = new ResizeObserver(() => {
      if (pending) return;
      pending = window.setTimeout(() => {
        pending = 0;
        sample();
      }, 120);
    });
    ro.observe(wrap);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      clearTimeout(pending);
      io.disconnect();
      ro.disconnect();
    };
  }, [src, pos, font, contrast]);

  return (
    <div ref={box} className="ascii-img" aria-hidden>
      {/* the plain photo: shown until (or unless) the text version is drawn */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" decoding="async" style={{ objectPosition: pos }} />
      <canvas ref={canvas} />
    </div>
  );
}
