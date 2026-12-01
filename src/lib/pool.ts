// A SELF-ADJUSTING POOL for AI requests (2026-12-01, "10x faster analyses").
//
// Before: batches ran 4 at a time, in fixed groups (the whole group waited for its slowest batch).
// Now: up to `start` batches run at once, and a new one starts the moment any finishes.
//   - If Anthropic says "too many requests" (429) or "overloaded" (529), the pool halves how many
//     run at once, waits a moment and tries that batch again: a busy minute slows the test down
//     instead of failing it.
//   - After every few successes in a row it lets one more run at once, up to `max`.
// So the speed settles at whatever the account's Anthropic rate limit allows.
//
// How far it can go is set by two environment variables on the WORKER (Railway):
//   EVAL_PARALLEL      how many at once to start with (default 12)
//   EVAL_PARALLEL_MAX  the ceiling (default 48)
// Higher Anthropic usage tiers allow more; the pool finds the limit by itself either way.

export type PoolOptions = {
  start: number;
  max: number;
  min?: number;
  retries?: number; // how many times one task may be retried after a rate limit (default 8)
  onLimit?: (info: { parallel: number; waitMs: number }) => void; // for logs
};

export function poolSize(): { start: number; max: number } {
  const num = (v: string | undefined, d: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 1 ? Math.floor(n) : d;
  };
  const max = Math.min(200, num(process.env.EVAL_PARALLEL_MAX, 48));
  const start = Math.min(max, num(process.env.EVAL_PARALLEL, 12));
  return { start, max };
}

// Is this the AI service saying "slow down" (rather than a real error)?
export function isRateLimit(err: unknown): boolean {
  const e = err as { status?: number; error?: { type?: string }; message?: string } | null;
  if (!e) return false;
  if (e.status === 429 || e.status === 529) return true;
  const type = e.error?.type ?? "";
  return type === "rate_limit_error" || type === "overloaded_error" || /rate.?limit|overloaded/i.test(e.message ?? "");
}

// How long the service asked us to wait (retry-after header), else a growing pause with jitter.
function waitFor(err: unknown, tries: number): number {
  const headers = (err as { headers?: Record<string, string> | Headers } | null)?.headers;
  let after: string | null | undefined;
  if (headers && typeof (headers as Headers).get === "function") after = (headers as Headers).get("retry-after");
  else if (headers) after = (headers as Record<string, string>)["retry-after"];
  const secs = Number(after);
  const base = Number.isFinite(secs) && secs > 0 ? secs * 1000 : Math.min(30_000, 1000 * 2 ** tries);
  return base + Math.floor(Math.random() * 500);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Run every task, at most `parallel` at once, adapting as described above. Results keep task order.
// A task that fails for any reason OTHER than a rate limit fails the whole pool (like Promise.all).
export async function runPool<T>(tasks: (() => Promise<T>)[], opts: PoolOptions): Promise<T[]> {
  const min = Math.max(1, opts.min ?? 2);
  const retries = opts.retries ?? 8;
  let parallel = Math.max(min, Math.min(opts.start, opts.max));
  let next = 0;
  let running = 0;
  let streak = 0;
  let failed: unknown = null;
  let pausedUntil = 0;
  const results: T[] = new Array(tasks.length);

  return new Promise<T[]>((resolve, reject) => {
    const launch = () => {
      if (failed) return;
      if (next >= tasks.length && running === 0) return resolve(results);
      while (running < parallel && next < tasks.length) {
        const index = next++;
        running++;
        void attempt(index, 0);
      }
    };

    const attempt = async (index: number, tries: number) => {
      const wait = pausedUntil - Date.now();
      if (wait > 0) await sleep(wait);
      try {
        results[index] = await tasks[index]();
        running--;
        // a run of successes: allow one more at once
        if (++streak >= Math.max(4, Math.ceil(parallel / 2)) && parallel < opts.max) {
          parallel++;
          streak = 0;
        }
        launch();
      } catch (err) {
        if (isRateLimit(err) && tries < retries) {
          streak = 0;
          parallel = Math.max(min, Math.floor(parallel / 2));
          const waitMs = waitFor(err, tries);
          pausedUntil = Math.max(pausedUntil, Date.now() + waitMs);
          opts.onLimit?.({ parallel, waitMs });
          await attempt(index, tries + 1); // same task again, after the pause
          return;
        }
        running--;
        failed = err;
        reject(err);
      }
    };

    launch();
  });
}
