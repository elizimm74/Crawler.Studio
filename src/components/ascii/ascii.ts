// THE ASCII LOOK (2026-12-01, founder sent a "loading ideas" video: figures and the claw logo drawn
// out of text characters on black, a faint "-.:=" grid everywhere). This file is the tiny engine
// both <AsciiLoader> and <AsciiMark> use. No library.
//
// How it works: we keep a grid of numbers (0 = dark, 1 = bright), one per character cell. Each frame
// the scene "paints" brightness into that grid, then every cell is drawn as a character: dim cells get
// light characters (". - :"), bright cells get heavy ones ("% $ # @"). That's the whole trick.

// light -> heavy. The first few are the faint background texture.
export const RAMP = " .-:=+*x%$&#@";

export type Grid = {
  cols: number;
  rows: number;
  cw: number; // one cell's width in CSS pixels
  ch: number; // one cell's height
  v: Float32Array; // brightness 0..1 per cell
  c: Uint16Array; // a forced character per cell (0 = pick from RAMP)
};

export function makeGrid(width: number, height: number, cw: number, ch: number): Grid {
  const cols = Math.ceil(width / cw);
  const rows = Math.ceil(height / ch);
  return { cols, rows, cw, ch, v: new Float32Array(cols * rows), c: new Uint16Array(cols * rows) };
}

// small, stable pseudo-random numbers (so the texture doesn't jump around between frames)
export function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

// The faint background: mostly dots and dashes, slowly drifting, like the video.
export function background(g: Grid, t: number) {
  for (let r = 0; r < g.rows; r++) {
    for (let k = 0; k < g.cols; k++) {
      const i = r * g.cols + k;
      const h = hash(i + Math.floor(t * 0.6 + hash(i) * 4) * 977);
      g.v[i] = 0.05 + h * 0.09;
      g.c[i] = 0;
    }
  }
}

// add brightness inside an ellipse given in PIXELS (cells are taller than wide, so we work in pixels)
export function blob(g: Grid, x: number, y: number, rx: number, ry: number, amount: number) {
  const k0 = Math.max(0, Math.floor((x - rx) / g.cw));
  const k1 = Math.min(g.cols - 1, Math.ceil((x + rx) / g.cw));
  const r0 = Math.max(0, Math.floor((y - ry) / g.ch));
  const r1 = Math.min(g.rows - 1, Math.ceil((y + ry) / g.ch));
  for (let r = r0; r <= r1; r++) {
    for (let k = k0; k <= k1; k++) {
      const dx = ((k + 0.5) * g.cw - x) / rx;
      const dy = ((r + 0.5) * g.ch - y) / ry;
      const d = dx * dx + dy * dy;
      if (d < 1) {
        const i = r * g.cols + k;
        g.v[i] = Math.max(g.v[i], amount * (1 - d * 0.55));
      }
    }
  }
}

// a thick line made of small blobs (limbs, strokes)
export function limb(g: Grid, x1: number, y1: number, x2: number, y2: number, w: number, amount: number) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.ceil(len / (w * 0.6)));
  for (let s = 0; s <= steps; s++) {
    const f = s / steps;
    blob(g, x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, w, w, amount);
  }
}

// an outline drawn with real line characters ("=" across, ":" down), for the page/phone wireframe
export function hline(g: Grid, x1: number, x2: number, y: number, amount: number, ch = "=") {
  const r = Math.round(y / g.ch);
  if (r < 0 || r >= g.rows) return;
  for (let k = Math.max(0, Math.round(x1 / g.cw)); k <= Math.min(g.cols - 1, Math.round(x2 / g.cw)); k++) {
    const i = r * g.cols + k;
    if (g.v[i] < amount) {
      g.v[i] = amount;
      g.c[i] = ch.charCodeAt(0);
    }
  }
}
export function vline(g: Grid, x: number, y1: number, y2: number, amount: number, ch = ":") {
  const k = Math.round(x / g.cw);
  if (k < 0 || k >= g.cols) return;
  for (let r = Math.max(0, Math.round(y1 / g.ch)); r <= Math.min(g.rows - 1, Math.round(y2 / g.ch)); r++) {
    const i = r * g.cols + k;
    if (g.v[i] < amount) {
      g.v[i] = amount;
      g.c[i] = ch.charCodeAt(0);
    }
  }
}

// draw the grid as characters. Brightness picks both the character and its grey.
// `solid = false` leaves the canvas see-through (only the characters show).
export function paint(ctx: CanvasRenderingContext2D, g: Grid, t: number, solid = true) {
  if (solid) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, g.cols * g.cw, g.rows * g.ch);
  } else ctx.clearRect(0, 0, g.cols * g.cw, g.rows * g.ch);
  ctx.textBaseline = "top";
  const top = RAMP.length - 1;
  for (let r = 0; r < g.rows; r++) {
    for (let k = 0; k < g.cols; k++) {
      const i = r * g.cols + k;
      const v = g.v[i];
      if (v < 0.04) continue;
      let ch: string;
      if (g.c[i]) ch = String.fromCharCode(g.c[i]);
      else {
        // a little shimmer on bright cells, so shapes feel alive
        const jitter = v > 0.3 ? (hash(i + Math.floor(t * 8)) - 0.5) * 0.18 : 0;
        ch = RAMP[Math.max(1, Math.min(top, Math.round((v + jitter) * top)))];
      }
      const grey = Math.round(60 + Math.min(1, v) * 195);
      ctx.fillStyle = `rgb(${grey} ${grey} ${grey})`;
      ctx.fillText(ch, k * g.cw, r * g.ch);
    }
  }
}

// set up a canvas for sharp text on retina screens
export function fitCanvas(canvas: HTMLCanvasElement, width: number, height: number, fontPx: number) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = `500 ${fontPx}px "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
  return ctx;
}

export const prefersStill = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-calm"));

// one walking person, drawn from blobs: head, body, swinging arms and legs
export function drawPerson(g: Grid, x: number, base: number, h: number, phase: number, a: number) {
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
