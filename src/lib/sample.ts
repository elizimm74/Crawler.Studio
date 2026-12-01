// BIG TESTS: how many customers' full answers a saved test keeps (2026-12-01, "10x faster").
// 30,000 answers would make a saved report tens of megabytes; 2,000 is plenty to browse and quote.
// Every number in the report (stats) is counted from ALL customers BEFORE this trims the list.
// The FIRST ones are kept: people are generated at random, so they're a fair sample, and the same
// seed keeps the same people for re-tests (before/after matching still works).
export const KEEP_ANSWERS = 2000;

type Sampleable = {
  personas: { id: string }[];
  verdicts: { personaId: string }[];
  sampled?: { kept: number; of: number };
};

export function keepSample<T extends Sampleable>(run: T, keep = KEEP_ANSWERS): T {
  if (run.personas.length <= keep) return run;
  const of = run.personas.length;
  run.personas = run.personas.slice(0, keep);
  const kept = new Set(run.personas.map((p) => p.id));
  run.verdicts = run.verdicts.filter((v) => kept.has(v.personaId));
  run.sampled = { kept: run.personas.length, of };
  return run;
}
