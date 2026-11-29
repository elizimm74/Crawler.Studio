"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import LaunchBanner from "@/components/landing/LaunchBanner";
import type { LaunchState } from "@/lib/launch";

export const SCENES = {
  // the founder's picture (a lone astronaut in a pink flower field), widened for computers by blending in
  // more of the same field; phones get the original tall picture. Source/licence: see docs/photo-credits.md.
  astronaut: { src: "/hero/astronaut-wide.webp", phone: "/hero/astronaut-tall.webp", label: "Astronaut in a flower field", pos: "70% 50%" },
  hills: { src: "/nature/peak.webp", label: "Green hills", pos: "50% 60%" },
  ridge: { src: "/nature/ridge.webp", label: "Mountain meadow", pos: "50% 70%" },
  valley: { src: "/nature/valley.webp", label: "Alpine valley", pos: "50% 75%" },
  grass: { src: "/nature/grass.webp", label: "Soft grass", pos: "50% 40%" },
} as const;
export type Scene = keyof typeof SCENES;
export const DEFAULT_SCENE: Scene = "astronaut";

export default function PhotoHero({ launch, starter, proof }: { launch: LaunchState; starter: number; proof: { tests: number; sites: number } | null }) {
  const [scene, setScene] = useState<Scene>(DEFAULT_SCENE);
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("scene");
    if (s && Object.hasOwn(SCENES, s)) setScene(s as Scene);
  }, []);
  const photo: { src: string; pos: string; phone?: string } = SCENES[scene];

  return (
    <section className="hero27 photo-hero" data-scene={scene} aria-labelledby="hero-title">
      {/* the photo + a soft dark wash so white text always reads */}
      <picture>
        {photo.phone && <source media="(max-width: 767px)" srcSet={photo.phone} />}
        <img src={photo.src} alt="" aria-hidden className="ph-photo" style={{ objectPosition: photo.pos }} fetchPriority="high" />
      </picture>
      <div className="ph-wash" aria-hidden />

      <div className="ph-inner">
        <LaunchBanner state={launch} className="ph-pill rise d1" />
        <p className="ph-kicker">AI customer simulation platform</p>
        <h1 id="hero-title" className="ph-title rise d1">
          Meet your customers before they meet your website.
        </h1>
        <p className="ph-sub">See who would buy, where visitors hesitate, and what to fix before you launch.</p>

        <div id="hero-start" className="ph-actions rise d2">
          <Link href="/onboarding" className="btn btn-primary h-14 px-10 text-base">
            Start free
          </Link>
          <a href="#report" className="btn btn-secondary h-14 px-7 text-base">
            See a sample report
          </a>
        </div>
        <p className="ph-small rise d3">
          Free · {starter} simulated customers · no card · results in a few minutes
          {proof ? ` · ${proof.tests.toLocaleString("en-US")} simulations run` : ""}
        </p>
      </div>

      {/* one example simulated customer (made up, and labelled so) */}
      <aside className="ph-card" aria-label="An example simulated customer">
        <p className="ph-card-note">Simulated customer · example</p>
        <p className="ph-card-head">45 · Nurse · Budget-conscious</p>
        <ol className="ph-journey" aria-label="Example customer journey">
          <li>Landing page</li>
          <li>Pricing</li>
          <li>Checkout</li>
        </ol>
        <p className="ph-card-verdict"><span aria-hidden="true" /> Would leave</p>
        <p className="ph-card-quote">&ldquo;Shipping cost only shows at the last step. I don&apos;t trust the total.&rdquo;</p>
      </aside>

    </section>
  );
}
