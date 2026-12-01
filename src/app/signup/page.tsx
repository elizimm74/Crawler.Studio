// /signup
// 2026-12-01 (founder's Crawler test of crawler.studio: most drop-off was at sign-up, because people
// couldn't see a result first): a sample result sits right next to the form, Google is the first,
// one-click option, and the free test + pay-once price are said up front.
import { Suspense } from "react";
import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import SampleResult from "@/components/SampleResult";
import { PACKS, STARTER_CUSTOMERS } from "@/lib/plans";

export const metadata = { title: "Start free", description: "Create a free Crawler account: 1 test with 25 simulated customers, no card needed.", alternates: { canonical: "/signup" } };

export default function Page() {
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-6 lg:grid-cols-[1fr_1fr] lg:gap-10">
      <div className="paper space-y-8 px-6 py-12 sm:px-10">
        <div>
          <h1 className="t-h1">Start free</h1>
          <p className="t-lead mt-4">
            Your first test is free: {STARTER_CUSTOMERS} simulated customers, no card. Need more? Pay once from ${PACKS[0].priceUsd}, no renewal.
          </p>
        </div>
        {/* Suspense: the form reads the ?next= part of the address. */}
        <Suspense>
          <AuthForm mode="signup" />
        </Suspense>
        <p className="text-sm text-muted">
          Want to look first?{" "}
          <Link href="/example" className="underline underline-offset-4">
            See a full sample report
          </Link>{" "}
          or{" "}
          <Link href="/one-pager" className="underline underline-offset-4">
            the one-page summary
          </Link>
          .
        </p>
      </div>
      <SampleResult />
    </div>
  );
}
