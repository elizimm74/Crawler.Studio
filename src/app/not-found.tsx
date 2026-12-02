// The "404" page (2026-12-02: the ASCII claw logo, like the rest of the site).
import Link from "next/link";
import { Arrow } from "@/components/landing/UrlForm";
import AsciiMark from "@/components/ascii/AsciiMark";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-12 text-center">
      <div className="mx-auto w-fit" aria-hidden>
        <AsciiMark size={220} />
      </div>
      <p className="t-label mt-6">error 404</p>
      <h1 className="t-h1 mt-4">Nothing here.</h1>
      <p className="t-lead mt-4">That link doesn&apos;t go anywhere. If it was a shared scorecard, the owner may have turned sharing off.</p>
      <Link href="/" className="btn btn-primary mt-8 h-12 px-6">
        Back home <Arrow />
      </Link>
    </div>
  );
}
