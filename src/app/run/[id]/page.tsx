"use client";
// /run/<id> — checks the server every 1.5 seconds until the run is done,
// then shows the report.
import { use, useEffect, useState } from "react";
import Link from "next/link";
import Report from "@/components/Report";
import CrowdProgress from "@/components/loading/CrowdProgress";
import JourneyView from "@/components/JourneyView";
import AppReport from "@/components/app/AppReport";
import type { AppRun } from "@/lib/app/pipeline";
import VideoReport from "@/components/video/VideoReport";
import type { VideoRun } from "@/lib/video/pipeline";
import type { Run } from "@/lib/pipeline";
import type { Journey } from "@/lib/types";

type Progress = {
  status: "running";
  stage: string;
  progress: { done: number; total: number };
  journey?: Journey; // live explorer steps
  filesPrefix: string; // where this test's screenshots are
};

type Done = (Run & { filesPrefix: string; kind?: undefined }) | (AppRun & { filesPrefix: string }) | (VideoRun & { filesPrefix: string });

export default function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<Done | Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A seconds counter, so the screen never looks frozen.
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let stopped = false;
    // Just paid on Stripe (?paid= / ?pack=)? Stripe tells our server a few seconds later, so keep
    // checking for up to ~40s until the full report unlocks (then stop).
    const justPaid = /[?&](paid|pack)=/.test(window.location.search);
    let paidTries = 0;
    async function poll() {
      try {
        const res = await fetch(`/api/tests/${id}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        if (stopped) return;
        setData(json);
        if (json.status === "running") setTimeout(poll, 1500);
        else if (justPaid && json.preview && paidTries++ < 20) setTimeout(poll, 2000);
      } catch (err) {
        if (!stopped) setError((err as Error).message);
      }
    }
    poll();
    return () => {
      stopped = true; // stop polling if the user leaves the page
    };
  }, [id]);

  if (error)
    return (
      <p role="alert" className="mx-auto max-w-2xl rounded-lg border border-line-strong bg-subtle p-4">
        {error} <button onClick={() => location.reload()} className="underline">Reconnect to this run</button>
      </p>
    );
  if (!data) return <p className="t-label mx-auto max-w-2xl">loading…</p>;

  if (data.status === "running") {
    if (data.progress.done === 0 && !data.stage.startsWith("The explorer")) return (
      <section className="rehearsal-setup"><p className="t-label">Simulation in progress</p>
        <h1 className="t-h1 mt-4">{data.stage}</h1><p className="mt-4 text-muted">You can leave this page and reopen the same run from your dashboard.</p>
      </section>
    );
    const pct = Math.round((data.progress.done / Math.max(1, data.progress.total)) * 100);
    // While the explorer works, show it live.
    if (data.stage.startsWith("The explorer")) {
      // Before the first step arrives, show an empty journey ("Opening the product…").
      const journey: Journey = ("journey" in data ? data.journey : undefined) ?? {
        task: "",
        access: "public",
        status: "running",
        summary: "",
        frictionPoints: [],
        steps: [],
        seconds: 0,
      };
      return (
        <div className="mx-auto max-w-4xl space-y-8">
          <div>
            <p className="t-label flex items-center gap-2">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
              live · {seconds}s
            </p>
            <h1 className="t-h1 mt-4">The explorer is trying your product</h1>
          </div>
          <JourneyView filesPrefix={data.filesPrefix} journey={journey} live />
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-5xl space-y-8">
        {/* a dot per simulated customer, lit by the REAL progress from the worker */}
        <CrowdProgress stage={data.stage} done={data.progress.done} total={data.progress.total} seconds={seconds} />
        <p className="sr-only" role="status">
          {data.progress.done} of {data.progress.total} customers reviewed, {pct}%.
        </p>
        {data.stage.startsWith("Viewers are scrolling") && (
          <p className="text-sm text-muted">
            3 different crowds scroll into your video frame by frame and decide when to swipe, so the report can show an honest range.
          </p>
        )}
        {data.stage.startsWith("Customers are going") && (
          <p className="text-sm text-muted">
            3 different crowds go through your screens one by one, so the report can show an honest range.
          </p>
        )}
        {data.stage.startsWith("Personas") && data.progress.done === 0 && (
          <p className="text-sm text-muted">
            The first batch goes alone so your site is saved for the rest (that makes the run cheaper). The remaining customers then
            review at the same time.
          </p>
        )}
        {data.stage.startsWith("Writing") && (
          <p className="text-sm text-muted">The smarter model is turning the results into ranked fixes. About 15–30 seconds.</p>
        )}
      </div>
    );
  }

  if (data.status === "error") {
    return (
      <div role="alert" className="mx-auto max-w-2xl space-y-2 rounded-xl border border-line-strong bg-subtle p-6">
        <p className="font-medium">This run failed.</p>
        <p className="text-sm text-muted">{data.error}</p>
        <Link href="/dashboard" className="btn btn-secondary">Return to dashboard</Link>
        <Link href="/onboarding" className="btn btn-text">Review a new test</Link>
      </div>
    );
  }

  if (data.kind === "video") return <VideoReport run={data} />;
  return data.kind === "app" ? <AppReport run={data} /> : <Report run={data} />;
}
