// The run screen while simulated customers review the product: the full-screen ASCII crowd
// (src/components/ascii/AsciiCrowd.tsx), driven by REAL answers (done / total from the worker),
// plus the stages of a test. Nothing here is faked.
import AsciiCrowd from "@/components/ascii/AsciiCrowd";
const STAGES = [
  ["Creating", "Building your simulated customers"],
  ["Customers", "Customers are reviewing"],
  ["Viewers", "Viewers are watching"],
  ["The explorer", "Trying the product"],
  ["Crunching", "Counting the answers"],
  ["Writing", "Writing your fixes"],
] as const;

export default function CrowdProgress({ stage, done, total, seconds, url = "" }: { stage: string; done: number; total: number; seconds: number; url?: string }) {
  // which stage are we in (by the worker's own stage text)
  const at = Math.max(0, STAGES.findIndex(([key]) => stage.startsWith(key) || stage.includes(key.toLowerCase())));
  const video = stage.startsWith("Viewers");
  const steps = STAGES.filter(([key]) => (key !== "The explorer" || stage.startsWith("The explorer")) && (video ? key !== "Customers" : key !== "Viewers"));

  // 2026-12-01: the whole screen is the ASCII crowd (one little person per simulated customer walks
  // into your page, tied to the REAL done/total). The old dot grid is gone.
  const where = displayHost(url);
  return (
    <AsciiCrowd
      done={Math.min(done, total)}
      total={total}
      host={where}
      seconds={seconds}
      phone={url.startsWith("app://") || url.startsWith("video://")}
      noun={video ? "viewers" : "customers"}
      steps={steps.map(([key, label]) => {
        const i = STAGES.findIndex(([k]) => k === key);
        return { label, state: i < at ? "done" : i === at ? "now" : "next" };
      })}
    />
  );
}

// "https://www.urgr.app/x" -> "URGR.APP"; app/video/idea tests get a plain name
function displayHost(url: string) {
  if (url.startsWith("app://")) return "YOUR APP";
  if (url.startsWith("video://")) return "YOUR VIDEO";
  if (url.startsWith("idea://")) return "YOUR IDEA";
  try {
    return new URL(url).hostname.replace(/^www\./, "").toUpperCase();
  } catch {
    return "YOUR SITE";
  }
}
