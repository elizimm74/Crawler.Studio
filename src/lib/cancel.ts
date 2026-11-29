// Why people cancel a monthly plan (shown in the cancel box, saved by save_cancel_reason, migration 0031).
// Browser-safe: no server code here. The ids MUST match the check in public.cancel_reasons.
export const CANCEL_REASONS = {
  too_expensive: "Too expensive",
  not_using: "I'm not using it enough",
  not_accurate: "The results weren't useful",
  missing_feature: "It's missing something I need",
  switching: "I'm switching to something else",
  one_launch: "I only needed it for one launch",
  other: "Something else",
} as const;
export type CancelReason = keyof typeof CANCEL_REASONS;
export const isCancelReason = (x: unknown): x is CancelReason => typeof x === "string" && x in CANCEL_REASONS;

