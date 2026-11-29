// REAL founder case studies (with the founder's permission). One entry per founder; the pages
// /case-studies and /case-studies/<slug> and the home page read this file, so editing it here
// updates everything.
// RULES (honesty):
//   - Only real people who said yes. Founders under 18 need a parent/guardian's OK too
//     (in writing) before they're public. Set `published: false` to hide the page instantly.
//   - Their numbers are THEIR numbers: always labelled "as reported by <name>", never presented as
//     Crawler's result unless a Crawler test actually caused it.
//   - `crawler` stays empty until the real test is done; the page then shows "coming soon".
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
      { value: "10k+", label: "a month" },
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
      { label: "Status", value: "Tested with Crawler · results coming soon" },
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
    // Added 2026-11-29 from the founder's message: name, product, "10k+ a month", X handle, photo.
    // NOT known yet (ask before adding): his age, what urgr is, the app icon, what "10k+ a month"
    // counts (revenue? users? downloads?), and his Crawler test + results.
    slug: "urgr",
    published: true,
    founder: "Ibrahim",
    product: "urgr",
    kind: "Founder story",
    photo: "/case-studies/urgr/ibrahim.jpg",
    photoAlt: "Ibrahim, the founder of urgr, taking a selfie at his desk",
    summary: "The founder behind urgr, doing 10k+ a month.",
    line: "Ibrahim, the founder of urgr, is running his product through Crawler.",
    stats: [
      { value: "10k+", label: "a month" },
    ],
    story: [
      {
        heading: "The founder",
        body: [
          "Ibrahim built urgr and agreed to share how he builds and launches, and to test his product with Crawler, so other founders can see what a test turns up.",
        ],
      },
      {
        heading: "The traction so far",
        body: [
          "urgr does 10k+ a month, as reported by Ibrahim.",
          "That's his own number. We don't claim Crawler caused it; this case study shows what simulated customers still stop at, and what he changes because of it.",
        ],
      },
      {
        heading: "How the Crawler test works",
        body: [
          "Crawler sends simulated customers through urgr the way a first-time visitor sees it: the first screen, the price and the sign-up. Each one has their own budget, patience and reason to be there, and decides whether they'd keep going.",
          "Every fix comes ranked by how many simulated customers it could win back. We'll publish the findings once Ibrahim has checked them.",
        ],
      },
    ],
    x: "Ibrahimmm",
    glance: [
      { label: "Founder", value: "Ibrahim" },
      { label: "Product", value: "urgr" },
      { label: "Traction", value: "10k+ a month (reported)" },
      { label: "Status", value: "Case study in progress · results coming soon" },
    ],
    plan: [
      { title: "Point Crawler at urgr", body: "Ibrahim adds urgr's address (or screenshots, for an app). Crawler never logs into anything.", status: "next" },
      { title: "Pick the crowd", body: "He chooses who the simulated customers are: their ages, budgets, mindsets and what they use today.", status: "next" },
      { title: "Run the simulation", body: "Each simulated customer goes through urgr with their own patience and dealbreaker, and decides.", status: "next" },
      { title: "Fix and re-test", body: "He gets fixes ranked by how many customers each could win back, ships the top ones, then re-tests the same crowd.", status: "next" },
    ],
    questions: [
      "Would you keep going after the first screen?",
      "Would you sign up or pay?",
      "What stopped you, in your own words?",
      "What would change your mind?",
    ],
    crawler: null,
  },
];

export const publishedCaseStudies = () => CASE_STUDIES.filter((c) => c.published);
export const findCaseStudy = (slug: string) => CASE_STUDIES.find((c) => c.slug === slug && c.published) ?? null;
