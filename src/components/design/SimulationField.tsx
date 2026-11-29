"use client";

import { useEffect, useRef } from "react";

type Field = "population" | "contours" | "frames";

export default function SimulationField({ field = "population" }: { field?: Field }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;

    function draw(progress: number) {
      if (!element || !ctx) return;
      const { clientWidth: width, clientHeight: height } = element;
      if (!width || !height) return;
      const density = Math.min(devicePixelRatio, 2);
      const pixelWidth = Math.round(width * density);
      const pixelHeight = Math.round(height * density);
      if (element.width !== pixelWidth || element.height !== pixelHeight) {
        element.width = pixelWidth;
        element.height = pixelHeight;
      }
      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (field === "population") {
        // A deterministic illustration. Angular spacing keeps the crowd evenly distributed.
        const radius = Math.min(width, height) * 0.43;
        for (let i = 0; i < 640; i++) {
          const angle = i * 2.399963;
          const r = Math.sqrt(i / 640);
          const separation = r * progress * 0.38;
          const x = width * 0.5 + Math.cos(angle) * radius * r * 1.3 + Math.sign(Math.cos(angle)) * separation * radius;
          const y = height * 0.5 + Math.sin(angle) * radius * r * 0.76 + Math.sin(x * 0.023) * separation * radius;
          ctx.fillStyle = `rgba(246,246,244,${0.22 + ((i * 29) % 61) / 100})`;
          ctx.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
        }
        return;
      }

      const traces = field === "frames" ? 5 : 13;
      for (let i = 0; i < traces; i++) {
        ctx.beginPath();
        ctx.strokeStyle = `rgba(245,245,242,${0.1 + (i % 5) * 0.095})`;
        for (let point = 0; point <= 100; point++) {
          const t = point / 100;
          const x = width * (0.04 + t * 0.92);
          const y = height * (0.18 + (i / traces) * 0.62 + Math.sin(t * 6 + i * 0.34) * 0.09 * Math.sin(t * Math.PI));
          if (point === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      if (field === "frames") {
        ctx.strokeStyle = "rgba(245,245,242,0.24)";
        for (let i = 1; i < 8; i++) ctx.strokeRect(width * i / 9, height * 0.17, width / 10, height * 0.61);
      }
    }

    let frame = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const paint = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      const motion = field === "population" && !reduced.matches && !document.documentElement.hasAttribute("data-calm");
      const progress = motion ? Math.max(0, Math.min(1, 1 - rect.bottom / innerHeight)) : 0;
      draw(progress);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const resize = new ResizeObserver(schedule);
    const calm = new MutationObserver(schedule);
    resize.observe(element);
    calm.observe(document.documentElement, { attributes: true, attributeFilter: ["data-calm"] });
    const visible = new IntersectionObserver(schedule);
    visible.observe(element);
    if (field === "population") window.addEventListener("scroll", schedule, { passive: true });
    reduced.addEventListener("change", schedule);
    schedule();
    return () => {
      resize.disconnect();
      visible.disconnect();
      calm.disconnect();
      reduced.removeEventListener("change", schedule);
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [field]);

  return <canvas ref={canvas} className="study-field" aria-hidden="true" />;
}
