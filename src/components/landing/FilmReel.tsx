// THE FILM (v41, 2026-11-29). The founder sent a cinematic AI-startup brand film ("same exact vibe").
// This is Crawler's own version, told in frames you scroll through: black-and-white photos with
// subtitles, a glowing typed question, single words that glow on black.
// Our own photos only (the astronaut + CC0 landscapes, see docs/photo-credits.md); no film
// footage, no real people, no other companies' logos. Every claim is true or labelled:
//   - "most visitors decide in seconds" = NN/g (named on /science)
//   - the finding = the made-up MealMate sample run, counted by our real report code
// Nothing is hidden until you scroll: every frame is ordinary content, so a fast flick never
// lands on an empty screen.
import ScrollGrow from "@/components/landing/ScrollGrow";
import AsciiImage from "@/components/ascii/AsciiImage";

type Finding = { count: number; total: number; category: string; quote?: string };

// 2026-12-02 ("ASCII design everywhere"): the photos are drawn in text characters (AsciiImage),
// with the plain photo underneath as the fallback.
const Photo = ({ src, pos = "50% 50%" }: { src: string; pos?: string }) => <AsciiImage src={src} pos={pos} />;

export default function FilmReel({ finding }: { finding: Finding | null }) {
  return (
    <section className="reel41 home-wide" aria-label="Why Crawler exists">
      <ScrollGrow />
      {/* 1 · black: one line that glows */}
      <div className="frame41 is-black">
        <p className="say">
          Launching without testing is a <span className="glow-word">bet</span>.
        </p>
      </div>

      {/* 2 · photo + subtitle */}
      <div className="frame41 film-photo grow41">
        <Photo src="/nature/peak.webp" pos="50% 60%" />
        <p className="subtitle">You build for months. You ship in a day.</p>
      </div>

      {/* 3 · photo + subtitle */}
      <div className="frame41 film-photo grow41">
        <Photo src="/nature/valley.webp" pos="50% 70%" />
        <p className="subtitle">Then most visitors decide in seconds, and never tell you why they didn&apos;t pay.</p>
      </div>

      {/* 3b · the numbers (founder's research, 2026-11-30): keep the wording "about" until a source link is added */}
      <div className="frame41 is-black">
        <p className="say">
          About <span className="glow-word">137,000</span> startups launch. Only about <span className="glow-word">10%</span> succeed.
        </p>
        <p className="mono-glow">
          Will yours?<span className="cursor" aria-hidden />
        </p>
      </div>

      {/* 4 · the typed question over the astronaut */}
      <div className="frame41 film-photo grow41">
        <Photo src="/hero/astronaut-wide.webp" pos="72% 50%" />
        <p className="mono-glow">
          What if you knew before launch day?<span className="cursor" aria-hidden />
        </p>
        <p className="subtitle">Before a rocket flies, its team rehearses the mission.</p>
      </div>

      {/* 5 · black: the answer, with a real finding from the sample report */}
      <div className="frame41 is-black">
        <p className="say">
          Meet your customers <span className="glow-word">before</span> they meet your website.
        </p>
        {finding && (
          <a href="#report" className="finding41 photo40-chip" style={{ position: "relative", left: "auto", bottom: "auto" }}>
            <span className="r39-kicker">From the sample report</span>
            <span>
              {finding.count} of {finding.total} simulated customers hesitated at <span className="lowercase">{finding.category}</span>.
            </span>
            {finding.quote && <span className="text-sm text-muted">&ldquo;{finding.quote}&rdquo;</span>}
          </a>
        )}
      </div>
    </section>
  );
}
