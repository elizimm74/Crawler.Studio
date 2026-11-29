"use client";
// CANCEL IN TWO TAPS (2026-11-29, founder: "easy cancellation, and ask why they cancelled").
// 1) "Cancel plan" opens a small box: why are you leaving? (one tap, optional note)
// 2) "Cancel my plan" -> Stripe stops the renewal. They keep the plan until the month they paid for
//    ends, then access stops on its own. "Keep my plan" undoes it any time before that.
// No guilt trips, no hidden steps, no "are you really sure" loops.
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CANCEL_REASONS, type CancelReason } from "@/lib/cancel";

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric" }) : "the end of this month");

export default function CancelPlan({ planName, cancelling, endsOn }: { planName: string; cancelling: boolean; endsOn: string | null }) {
  const router = useRouter();
  const box = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<CancelReason | null>(null);
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<{ cancelled: boolean; until: string | null }>({ cancelled: cancelling, until: endsOn });

  async function send(undo: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(undo ? { undo: true } : { reason, detail }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Something went wrong.");
      setState({ cancelled: !undo, until: undo ? state.until : (d.until ?? state.until) });
      box.current?.close();
      setTimeout(() => router.refresh(), 2500); // Stripe tells our server a moment later
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (state.cancelled) {
    return (
      <div className="rounded-xl border border-line p-4">
        <p className="font-medium">Your {planName} plan is cancelled.</p>
        <p className="mt-1 text-sm text-muted">
          You keep it until {day(state.until)}. After that it won&apos;t renew, you won&apos;t be charged again, and new tests will need a plan or a one-time analysis.
          Your reports stay yours.
        </p>
        <button type="button" disabled={busy} aria-busy={busy} onClick={() => void send(true)} className="btn btn-secondary mt-3 h-11 px-4 text-sm">
          {busy ? "Working…" : "Keep my plan"}
        </button>
        {error && (
          <p role="alert" className="mt-2 text-sm text-muted">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      <button type="button" onClick={() => box.current?.showModal()} className="btn btn-ghost h-11 px-4 text-sm">
        Cancel plan
      </button>
      <dialog
        ref={box}
        className="paysheet cancel-sheet"
        aria-labelledby="cancel-title"
        onClick={(e) => {
          if (e.target === box.current) box.current?.close();
        }}
      >
        <form
          className="paysheet-body"
          onSubmit={(e) => {
            e.preventDefault();
            if (reason) void send(false);
          }}
        >
          <p className="t-label">cancel {planName}</p>
          <h2 id="cancel-title" className="mt-1 text-2xl font-bold tracking-tight">
            Sorry to see you go. Why are you leaving?
          </h2>
          <p className="mt-2 text-sm text-muted">One tap. It goes straight to the founder and helps us fix Crawler.</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2" role="group" aria-label="Why are you cancelling">
            {(Object.keys(CANCEL_REASONS) as CancelReason[]).map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)} className="chip h-12 justify-start px-4 text-left text-[15px]" aria-pressed={reason === r}>
                {CANCEL_REASONS[r]}
              </button>
            ))}
          </div>
          <label className="mt-4 block">
            <span className="text-sm font-medium">
              Anything else? <span className="font-normal text-faint">optional</span>
            </span>
            <textarea value={detail} onChange={(e) => setDetail(e.target.value.slice(0, 500))} rows={3} className="field mt-2" placeholder="What would have made you stay?" />
          </label>
          <p className="mt-4 text-sm text-muted">
            You keep {planName} until {day(endsOn)}. It won&apos;t renew after that, and you can undo this any time before then.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
            <button type="submit" disabled={!reason || busy} aria-busy={busy} className="btn btn-primary h-12 flex-1">
              {busy ? "Cancelling…" : "Cancel my plan"}
            </button>
            <button type="button" onClick={() => box.current?.close()} className="btn btn-secondary h-12 flex-1">
              Keep my plan
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm text-muted">
              {error}
            </p>
          )}
        </form>
      </dialog>
    </>
  );
}
