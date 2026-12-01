// The frame around every page: <html>, <body>, the top bar and the footer.
import NavScroll from "@/components/NavScroll";
import NavLink from "@/components/NavLink";
import PressFeedback from "@/components/PressFeedback";
import CalmToggle from "@/components/CalmToggle";
import type { Metadata } from "next";
import Link from "next/link";
import PhoneMenu from "@/components/PhoneMenu";
import FirstTouch from "@/components/FirstTouch";
import PaywallSheet from "@/components/PaywallSheet";
import TestingStatus from "@/components/TestingStatus";
import { stripeEnabled } from "@/lib/stripe";
import "./globals.css";
import { APP_NAME, SITE_URL } from "@/lib/config";
import { currentUser } from "@/lib/supabase/server";
import { AUTH_ENABLED } from "@/lib/supabase/config";
import Mark from "@/components/Mark";

// Runs before the page is drawn: should the landing intro play? Once per tab,
// and never for people who turned off animations. (See src/components/landing/Intro.tsx.)
// The opening claw animation plays once per tab on laptops/desktops only. Phones skip it: phone
// visitors decide in seconds, and Crawler's own simulated customers flagged ~2s of blank screen.
// 2026-11-23 overhaul: the claw intro is OFF (it held the hero back ~2.8s; the brief asks for no
// unnecessary animation). Intro.tsx is kept, so it can come back by restoring the old condition here.
const INTRO_SCRIPT = `try{var d=document.documentElement,c=localStorage.getItem("crawler-calm")==="1";if(c)d.dataset.calm="1";d.dataset.intro="skip"}catch(e){document.documentElement.dataset.intro="skip"}`;

// Build every page fresh for each visitor, so the header always shows
// whether THIS person is signed in.
export const dynamic = "force-dynamic";

const DESCRIPTION =
  "AI customer simulations for your website, store or app. See what makes people buy, what makes them leave, and what to fix before launch. Simulated buying intent, not real purchases.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Crawler: AI customer simulations for your website", template: "%s · Crawler" },
  description: DESCRIPTION,
  // The card people see when the link is shared (X, iMessage, Slack...).
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: "Would your customers actually buy? Crawler",
    description: DESCRIPTION,
    images: [{ url: "/api/og/home", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title: "Would your customers actually buy? Crawler", description: DESCRIPTION, images: ["/api/og/home"] },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await currentUser();

  return (
    // suppressHydrationWarning: the intro script below adds data-intro to <html> before React loads.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      </head>
      {/* flex column: the footer stays at the bottom even on short pages */}
      <body className="flex min-h-screen flex-col">
        {/* home page only: blue claws scratch a white page open */}
        <FirstTouch />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-bg focus:p-4">
          Skip to content
        </a>
        {/* NavScroll marks html[data-scrolled] so the header gets its hairline */}
        <NavScroll />
        {/* scrolling is the browser's own (2026-11-29 brief): no wheel smoothing, no hide-until-scrolled
            reveals, so a fast flick, an anchor jump or a mid-page reload never shows a blank screen */}
        <PressFeedback />
        {/* v40 header (Rork / Linear style): a plain full-width bar. Logo left, 3 quiet links in the
            middle, one white pill on the right. A hairline appears once you scroll (NavScroll). */}
        <header className="site-header bar40 sticky top-0 z-40">
          <div className="home-wide grid h-16 grid-cols-[1fr_auto] items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
            <Logo />
            <nav className="hidden items-center gap-1 text-sm md:flex" aria-label="Main">
              {user ? (
                <>
                  <NavLink href="/dashboard">Dashboard</NavLink>
                  <NavLink href="/tests">My tests</NavLink>
                  <NavLink href="/pricing">Pricing</NavLink>
                </>
              ) : (
                <span aria-hidden />
              )}
            </nav>
            <div className="flex items-center justify-end gap-1 text-sm">
              {user ? (
                <>
                  <form action="/auth/signout" method="post" className="hidden sm:block">
                    <button className="btn btn-text h-10 text-sm">Sign out</button>
                  </form>
                  <Link href="/onboarding" className="btn btn-primary h-10 px-5 text-sm">
                    New simulation
                  </Link>
                </>
              ) : (
                <>
                  {/* signed out: a quiet top bar (founder, 2026-12-01): FAQ · Sign in · Start. Pricing,
                      Science, Case studies and the sample report live in the footer + phone menu. */}
                  <Link href="/#faq" className="btn btn-text hidden h-10 text-sm sm:inline-flex">
                    FAQ
                  </Link>
                  {AUTH_ENABLED && (
                    <Link href="/signin" className="btn btn-secondary hidden h-10 px-5 text-sm sm:inline-flex">
                      Sign in
                    </Link>
                  )}
                  {/* the ONE call to action */}
                  <Link href="/onboarding" className="btn btn-primary h-10 px-5 text-sm">
                    Start
                  </Link>
                </>
              )}
              <PhoneMenu signedIn={Boolean(user)} accounts={AUTH_ENABLED} />
            </div>
          </div>
        </header>

        <main id="main" className="page page-enter flex-1 pb-24 pt-12 sm:pt-16">
          {children}
        </main>

        {/* v40 footer (Rork style): one rounded panel with link columns */}
        <footer className="home-wide pb-8">
          <div className="foot40">
            <div className="flex flex-col justify-between gap-6">
              <Logo small />
              <div className="flex flex-col gap-2 text-xs text-faint">
                <CalmToggle />
                <span>© {new Date().getFullYear()} Crawler</span>
              </div>
            </div>
            {FOOTER.map(([title, links]) => (
              <nav key={title} aria-label={title}>
                <p className="text-sm font-medium text-fg">{title}</p>
                <ul className="mt-4 space-y-3 text-sm">
                  {(title === "Product" && user ? [["Home page", "/?home=1"] as const, ...links] : links).map(([label, href]) => (
                    <li key={href}>
                      <Link href={href} className="text-muted transition-colors hover:text-fg">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </footer>
        {/* the in-flow plans sheet (opens when a report is locked or a test needs a plan) */}
        {(user || !AUTH_ENABLED) && <PaywallSheet payments={stripeEnabled()} />}
        {/* "testing is paused" banner when the worker's AI key is rejected / the worker is down */}
        {user && <TestingStatus />}
      </body>
    </html>
  );
}

const FOOTER: [string, (readonly [string, string])[]][] = [
  ["Product", [["Sample report", "/example"], ["Pricing", "/pricing"], ["Free paywall checker", "/tools/paywall-checker"]]],
  ["Trust", [["The science", "/science"], ["Accuracy", "/accuracy"], ["Case studies", "/case-studies"], ["One-page summary", "/one-pager"]]],
  ["Legal", [["Terms", "/terms"], ["Privacy", "/privacy"], ["Refunds", "/refunds"]]],
];

// "crawler" with the claw-scratch logo in front.
function Logo({ small }: { small?: boolean }) {
  return (
    <Link href="/" className={`inline-flex min-h-11 items-center gap-2 font-medium tracking-tight text-fg ${small ? "text-sm" : "text-[17px]"}`}>
      {/* the scratch mark (white, black border) + the wordmark: Crawler's brand lockup */}
      <span className={`logo-tile ${small ? "is-small" : ""}`} aria-hidden>
        <Mark size={small ? 26 : 36} />
      </span>
      <span className="logo-word">{APP_NAME.toLowerCase()}</span>
    </Link>
  );
}

// NavLink (src/components/NavLink.tsx) marks the page you're on.
