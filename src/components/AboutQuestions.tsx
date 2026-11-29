"use client";
// The "about you" questions, ONE PER SCREEN (2026-11-29, founder: "make sure the questions are not
// all on one page"). Used at the end of onboarding (brand-new accounts) and on /welcome.
// Tapping an answer moves on by itself after a short pause (except "Other", which needs typing).
// Every question is optional: "Skip" moves on, and the last one finishes.
import { useEffect, useRef, useState } from "react";
import { AGES, GOALS, HEARD, ROLES, STAGES, type About } from "@/lib/insights";
import { Arrow } from "@/components/landing/UrlForm";

type ChoiceQ = {
  key: keyof About;
  title: string;
  options: Record<string, string>;
};
const CHOICES: ChoiceQ[] = [
  { key: "role", title: "What describes you best?", options: ROLES },
  { key: "stage", title: "Where is your product?", options: STAGES },
  { key: "goal", title: "What do you want most?", options: GOALS },
  {
    key: "age",
    title: "How old are you?",
    options: Object.fromEntries(AGES.map((a) => [a, a])),
  },
  { key: "heard", title: "Where did you hear about Crawler?", options: HEARD },
];

// An optional text question shown first (the welcome page asks "What are you working on?").
type Intro = {
  title: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
};

type Props = {
  about: About;
  setAbout: (f: (a: About) => About) => void;
  intro?: Intro;
  offset: number; // screens before these (for "N of M")
  total: number; // all screens in the flow
  onBack?: () => void; // from the first question
  onFinish: () => void;
  busy: boolean;
  finishLabel: string;
  onIndex?: (i: number) => void; // tells the page which question is showing (its own progress bar)
  bar?: boolean; // draw our own progress bar (onboarding already has one at the top)
};

export const ABOUT_SCREENS = CHOICES.length; // + 1 when there's an intro question

export default function AboutQuestions({
  about,
  setAbout,
  intro,
  offset,
  total,
  onBack,
  onFinish,
  busy,
  finishLabel,
  onIndex,
  bar = true,
}: Props) {
  const count = CHOICES.length + (intro ? 1 : 0);
  const [i, setI] = useState(0);
  const timer = useRef<number | null>(null);
  const last = i === count - 1;
  const q = intro ? (i === 0 ? null : CHOICES[i - 1]) : CHOICES[i];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    onIndex?.(i);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the question changes
  }, [i]);

  const next = () => (last ? onFinish() : setI((n) => n + 1));
  const back = () => (i === 0 ? onBack?.() : setI((n) => n - 1));

  function pick(key: keyof About, v: string) {
    const picked = about[key] !== v;
    setAbout((a) => ({
      ...a,
      [key]: picked ? v : undefined,
      ...(key === "heard" && v !== "other" ? { heardOther: undefined } : {}),
    }));
    // move on by itself, unless they need to type where ("Other")
    if (picked && !(key === "heard" && v === "other")) {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(next, 320);
    }
  }

  return (
    <form
      className="mt-12"
      aria-labelledby="about-q"
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      {(i > 0 || onBack) && (
        <button
          type="button"
          onClick={back}
          className="btn btn-text -ml-3 h-10 text-sm"
        >
          ← Back
        </button>
      )}
      <p className="t-label mt-4">
        step {offset + i + 1} of {total} · optional
      </p>
      {/* thin progress bar through the questions */}
      {bar && (
        <div
          className="mt-3 h-1 w-full overflow-hidden rounded-full bg-subtle"
          aria-hidden
        >
          <div
            className="h-full rounded-full bg-fg transition-[width] duration-300"
            style={{ width: `${((offset + i + 1) / total) * 100}%` }}
          />
        </div>
      )}

      <div key={i} className="about-q">
        <h1
          id="about-q"
          className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl"
        >
          {q ? q.title : intro!.title}
        </h1>
        {q ? (
          <div
            className="mt-8 flex flex-wrap gap-2"
            role="group"
            aria-label={q.title}
          >
            {Object.entries(q.options).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={about[q.key] === v}
                onClick={() => pick(q.key, v)}
                className="chip h-12 px-5 text-[15px]"
              >
                {label}
              </button>
            ))}
          </div>
        ) : (
          <input
            autoFocus
            value={intro!.value}
            onChange={(e) => intro!.onChange(e.target.value.slice(0, 200))}
            placeholder={intro!.placeholder}
            className="field mt-8"
            aria-label={intro!.title}
          />
        )}
        {q?.key === "heard" && about.heard === "other" && (
          <input
            autoFocus
            value={about.heardOther ?? ""}
            onChange={(e) =>
              setAbout((a) => ({
                ...a,
                heardOther: e.target.value.slice(0, 80),
              }))
            }
            placeholder="Where? e.g. a newsletter, a Discord, a podcast"
            className="field mt-4"
            aria-label="Where did you hear about Crawler"
          />
        )}
      </div>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={busy}
          aria-busy={busy}
          className="btn btn-primary h-14 flex-1 text-base"
        >
          {busy ? "Starting…" : last ? finishLabel : "Next"}
          {!busy && <Arrow />}
        </button>
        {!last && (
          <button
            type="button"
            disabled={busy}
            onClick={next}
            className="btn btn-ghost h-14 px-6 text-base"
          >
            Skip
          </button>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-faint">
        Crawler is for people 13 and older. We only look at these answers as
        totals, never sell them, and never show them publicly.
      </p>
    </form>
  );
}
