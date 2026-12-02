// REAL founder case studies (with the founder's permission). One entry per founder; the pages
// /case-studies and /case-studies/<slug> and the home page read this file, so editing it here
// updates everything.
// RULES (honesty):
//   - Only real people who said yes. Founders under 18 need a parent/guardian's OK too
//     (in writing) before they're public. Set `published: false` to hide the page instantly.
//   - Their numbers are THEIR numbers: always labelled "as reported by <name>", never presented as
//     Crawler's result unless a Crawler test actually caused it.
//   - `crawler` stays empty until the real test is done; until then the page shows NO results section
//     and the home page doesn't list it (2026-12-02: no "being written up" placeholders).
export type CaseStudy = {
  slug: string;
  published: boolean;
  founder: string;
  age?: number; // only when the founder told us
  product: string;
  kind: string; // what was / will be tested
  photo: string;
  photoAlt: string;
  icon?: string; // the product's icon, when we have it
  iconAlt?: string;
  summary: string; // one line for cards
  line: string; // one sentence for the home page card (facts only)
  stats: { value: string; label: string }[]; // as reported by the founder
  story: { heading: string; body: string[] }[];
  glance: { label: string; value: string }[]; // the "At a glance" card (facts only)
  x?: string; // the founder's X (Twitter) handle, without the @
  // how this founder's Crawler test runs; status moves to "done" as each step really happens
  plan: { title: string; body: string; status: "done" | "now" | "next" }[];
  questions: string[]; // what every simulated customer answers in this test
  crawler: null | { tested: string; found: string[]; changed: string[]; quote?: string };
};

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: "handle-lab",
    published: true,
    founder: "Rubin Netai",
    age: 15,
    product: "Handle Lab",
    kind: "Mobile app",
    photo: "/case-studies/handle-lab/rubin.jpg",
    photoAlt: "Rubin Netai, the 15-year-old founder of Handle Lab, giving a thumbs up",
    icon: "/case-studies/handle-lab/icon.jpg",
    iconAlt: "The Handle Lab app icon: an orange basketball with a ring around it, dropping through a net",
    summary: "A 15-year-old founder whose basketball app climbed 150+ places in the sports rankings.",
    line: "Rubin Netai, 15, ran Handle Lab's onboarding and paywall through Crawler.",
    stats: [
      { value: "15", label: "years old" },
      { value: "+150", label: "places in the sports rankings" },
      { value: "10k+", label: "a month (as reported by Rubin)" },
    ],
    story: [
      {
        heading: "The founder",
        body: [
          "Rubin Netai is 15. He created Handle Lab, a basketball app, and runs it himself.",
          "He agreed to share how he builds and launches, and how he used Crawler to test Handle Lab, so other young founders can see what a test turns up.",
        ],
      },
      {
        heading: "The traction so far",
        body: [
          "Handle Lab has climbed more than 150 places in the sports rankings and does 10k+ a month, as reported by Rubin.",
          "Those are Rubin's own numbers. We don't claim Crawler caused them; this case study shows how he used Crawler to look for what still stops people from downloading, starting a trial or paying.",
        ],
      },
      {
        heading: "How Rubin used Crawler",
        body: [
          "Rubin used Crawler to test Handle Lab. He added screenshots of the app's onboarding and paywall, picked the kind of people he wants as customers, and let simulated customers go through the screens one by one.",
          "Even an app that is growing loses many of the people who look at it. Crawler sends simulated customers through the app's onboarding and paywall, from screenshots, and reports where they hesitate and why.",
          "Every fix comes ranked by how many simulated customers it could win back, so Rubin can decide what to change first.",
        ],
      },
    ],
    x: "rubin901",
    glance: [
      { label: "Founder", value: "Rubin Netai, 15" },
      { label: "Product", value: "Handle Lab" },
      { label: "Type", value: "Basketball app" },
      { label: "Traction", value: "+150 in sports rankings · 10k+ a month (reported)" },
      { label: "Crawler test", value: "Mobile app: onboarding and paywall" },
      { label: "Status", value: "Tested with Crawler" },
    ],
    plan: [
      { title: "Collect the screens", body: "Rubin adds screenshots of Handle Lab's onboarding and paywall, in order. Crawler never logs into the app.", status: "done" },
      { title: "Pick the crowd", body: "He chooses who the simulated customers are: their ages, budgets, mindsets and what they use today.", status: "done" },
      { title: "Run the simulation", body: "Each simulated customer goes through the screens on their own phone, with their own patience and dealbreaker, and decides.", status: "done" },
      { title: "Fix and re-test", body: "Rubin gets fixes ranked by how many customers each could win back, ships the top ones, then re-tests the same crowd.", status: "next" },
    ],
    questions: [
      "Would you keep going after the first screen?",
      "Would you start the free trial or pay?",
      "What stopped you, in your own words?",
      "What would change your mind?",
    ],
    crawler: null,
  },
  {
    // From the founder (2026-11-29): name, age 17 (he agreed to the case study), urgr, 10k+ a month
    // in REVENUE, X handle, photo. What urgr is comes from its own site, urgr.app.
    // Under 18: a parent/guardian's written OK is still needed (see the rules at the top).
    // `crawler` is filled ONLY from a real Crawler test, never made up.
    slug: "urgr",
    published: true,
    founder: "Ibrahim",
    age: 17,
    product: "urgr",
    kind: "Mobile app",
    photo: "/case-studies/urgr/ibrahim.jpg",
    photoAlt: "Ibrahim, the founder of urgr, taking a selfie at his desk",
    summary: "A 17-year-old founder whose app helps people quit binge eating, doing 10k+ a month in revenue.",
    line: "Ibrahim, 17, ran urgr's website through 1,000 simulated customers.",
    stats: [
      { value: "17", label: "years old" },
      { value: "10k+", label: "a month in revenue" },
    ],
    story: [
      {
        heading: "The founder",
        body: [
          "Ibrahim is 17. He built urgr, an app that helps people quit binge eating and junk food, and agreed to share how he builds and launches, and to test his product with Crawler, so other founders can see what a test turns up.",
        ],
      },
      {
        heading: "The traction so far",
        body: [
          "urgr makes 10k+ a month in revenue, as reported by Ibrahim.",
          "That's his own number. We don't claim Crawler caused it; this case study shows what simulated customers still stop at, and what he changes because of it.",
        ],
      },
      {
        heading: "How Ibrahim used Crawler",
        body: [
          "Crawler sends simulated customers through urgr the way a first-time visitor sees it: the first screen, the price and the sign-up. Each one has their own budget, patience and reason to be there, and decides whether they'd keep going.",
          "Every fix comes ranked by how many simulated customers it could win back. The results are below, exactly as Crawler counted them.",
        ],
      },
    ],
    x: "Ibrahimmm",
    glance: [
      { label: "Founder", value: "Ibrahim, 17" },
      { label: "Product", value: "urgr" },
      { label: "Type", value: "App to quit binge eating" },
      { label: "Traction", value: "10k+ a month in revenue (reported)" },
      { label: "Crawler test", value: "Website, 1,000 simulated customers" },
      { label: "Result", value: "0 sign up · 131 maybe · 869 no" },
    ],
    plan: [
      { title: "Point Crawler at urgr", body: "Crawler opened urgr.app like a first-time visitor. It never logs into anything.", status: "done" },
      { title: "Pick the crowd", body: "1,000 simulated customers from the audience Crawler suggested: people who struggle with binge or emotional eating, with their own ages, budgets and mindsets.", status: "done" },
      { title: "Run the simulation", body: "Each simulated customer went through the website with their own patience and dealbreaker, and decided.", status: "done" },
      { title: "Fix and re-test", body: "He gets fixes ranked by how many customers each could win back, ships the top ones, then re-tests the same crowd.", status: "next" },
    ],
    questions: [
      "Would you keep going after the first screen?",
      "Would you sign up or pay?",
      "What stopped you, in your own words?",
      "What would change your mind?",
    ],
    // REAL Crawler test, run 2026-11-29 on the live system (test 5b1ba772d2, 1,000 simulated
    // customers, AI cost $0.23). Numbers copied from the saved report, NOT made up.
    crawler: {
      tested: "urgr.app, the website, with 1,000 simulated customers from the audience Crawler suggested (people who struggle with binge or emotional eating). They saw the website only, not the app, where the price is shown.",
      found: [
        "0 of 1,000 said they'd sign up from the website, 131 said maybe and 869 said no.",
        "277 left at the first screen; 652 more left looking for a price. No price appears anywhere on the site, and price was the main objection for 541 of them.",
        "124 didn't trust it, mostly because \"Trusted by 10,000+ users\" and \"7K+ people\" appear on the same page.",
        "Top fix: show the monthly and annual price and the 3-day trial terms under the hero. Crawler counts it could win back about 104 of the 1,000.",
        "Next: say by the button whether a card is needed and when billing starts (about 27 more).",
      ],
      changed: [],
    },
  },
];

export const publishedCaseStudies = () => CASE_STUDIES.filter((c) => c.published);
export const findCaseStudy = (slug: string) => CASE_STUDIES.find((c) => c.slug === slug && c.published) ?? null;
