// The product name. Change it here and it updates everywhere.
export const APP_NAME = "Crawler";

// Where the site lives (share links, social images, Stripe's return pages, sign-in emails).
// NEXT_PUBLIC_SITE_URL wins if set; otherwise the real domain in production, your computer in dev.
export const PUBLIC_DOMAIN = "https://crawler.studio";
// 2026-12-02: in production a *.vercel.app address is IGNORED (it's the staging copy). The sitemap,
// robots.txt, canonical tags and link-preview images must always point at the real domain, even if
// NEXT_PUBLIC_SITE_URL on Vercel still holds the old staging address.
function pickSiteUrl() {
  const set = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (process.env.NODE_ENV !== "production") return set || "http://localhost:3000";
  if (!set || /\.vercel\.app\/?$/i.test(set)) return PUBLIC_DOMAIN;
  return set;
}
export const SITE_URL = pickSiteUrl().replace(/\/$/, "");
