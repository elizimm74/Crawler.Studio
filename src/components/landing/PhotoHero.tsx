"use client";
// HOME HERO v11 "What happens after you launch?" (2026-11-29, founder's first-run brief).
// Message on the left, the astronaut on the right (kept from v10), one dark fade so the words always read.
// ONE story: the question in a founder's head, what Crawler does in one sentence, one main action.
// Everything here is TRUE: the free test is 25 simulated customers and needs no card.
// Photos: see docs/photo-credits.md. Preview other scenes with /?home=1&scene=ridge.
import { useEffect, useState } from "react";
import Link from "next/link";
import LaunchBanner from "@/components/landing/LaunchBanner";
import type { LaunchState } from "@/lib/launch";

export const SCENES = {
  // the founder's picture (a lone astronaut in a pink flower field), widened for computers;
  // phones get the tall version cropped so the visor stays in view.
  astronaut: { src: "/hero/astronaut-wide.webp", phone: "/hero/astronaut-tall.webp", label: "Astronaut in a flower field", pos: "70% 50%" },
  hills: { src: "/nature/peak.webp", label: "Green hills", pos: "50% 60%" },
  ridge: { src: "/nature/ridge.webp", label: "Mountain meadow", pos: "50% 70%" },
  valley: { src: "/nature/valley.webp", label: "Alpine valley", pos: "50% 75%" },
  grass: { src: "/nature/grass.webp", label: "Soft grass", pos: "50% 40%" },
} as const;
export type Scene = keyof typeof SCENES;
export const DEFAULT_SCENE: Scene = "astronaut";

export default function PhotoHero({ launch, starter }: { launch: LaunchState; starter: number }) {
  const [scene, setScene] = useState<Scene>(DEFAULT_SCENE);
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("scene");
    if (s && s in SCENES) setScene(s as Scene);
  }, []);
  const photo: { src: string; pos: string; phone?: string } = SCENES[scene];

  return (
    <section className="hero27 photo-hero hero39" data-scene={scene} aria-labelledby="hero-title">
      <picture>
        {photo.phone && <source media="(max-width: 767px)" srcSet={photo.phone} />}
        <img src={photo.src} alt="" aria-hidden className="ph-photo" style={{ objectPosition: photo.pos }} fetchPriority="high" />
      </picture>
      <div className="ph-wash" aria-hidden />

      <div className="ph-inner home-wide">
        {/* the launch offer as ONE short line; eligibility lives behind the link */}
        <LaunchBanner state={launch} short className="ph-pill" />
        <h1 id="hero-title" className="h39-title">
          What happens <br className="hidden md:inline" />
          after you launch?
        </h1>
        <p className="h39-lead">Send simulated customers through your site. See who would buy, where they hesitate, and what to fix before launch.</p>
        <div id="hero-start" className="ph-actions">
          <Link href="/onboarding" className="btn btn-primary h-14 px-9 text-base">
            Test my site
          </Link>
          <a href="#report" className="btn btn-secondary h-14 px-7 text-base">
            See a sample report
          </a>
        </div>
        <p className="h39-small">{starter} simulated customers free · No card needed</p>
      </div>
    </section>
  );
}
