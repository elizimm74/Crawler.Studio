# Payments (Stripe): monthly plans + pay per analysis

**Current pricing (2026-11-27): see `src/lib/plans.ts` (the single source) and `docs/pricing.md`.**
Free trial $0 (25 Crawlers, once) · Starter $19/mo (1,000) · Growth $49/mo (5,000, Ad Analysis) · Pro $99/mo (15,000) · Agency $199/mo (40,000) · Enterprise (form).
Pay per analysis (one time, never expires, no Ad Analysis): 100 $9 · 250 $19 · 500 $29 · 1,000 $49. Monthly billing only (no yearly).
1 Crawler = 1 simulated customer. The allowance resets every billing month; a plan that ended stops working at once (no gaps).

## How it works (plain English)
1. A signed-in person picks a plan or a one-time analysis (pricing page, or the plans sheet that opens when they run out). Our server (`/api/checkout`) asks Stripe for a checkout page. The price comes from `src/lib/plans.ts` on OUR server, never the browser. After paying, Stripe sends them back to the SAME page they were on.
2. They pay on **Stripe's** page. Crawler never sees card details.
3. Stripe calls our **webhook** (`/api/stripe/webhook`). We check Stripe's signature first.
   - `customer.subscription.created / updated / deleted` -> `sync_subscription` saves the plan, status and billing period.
   - `checkout.session.completed` -> a one-time analysis adds its Crawlers (`record_pack`, once per payment).
   - `invoice.paid` -> recorded for your Slack money stats.
4. **Starting a test** (`start_test` in the database) checks the plan, the size and what's left. The browser only asks; the database decides.
5. A failed payment (past_due) blocks NEW tests until the card works.
6. **Manage billing** (`/api/billing`) opens Stripe's customer portal (card, invoices). **Cancel** has its own button in Settings that asks why first; access stays until the paid month ends.

Files: `src/lib/stripe.ts`, `src/app/api/checkout/route.ts`, `src/app/api/billing/**`, `src/app/api/stripe/webhook/route.ts`, `src/components/PaywallSheet.tsx`, `src/components/CancelPlan.tsx`, migrations `0013` to `0031`.

## Switch it on (with your dad, he owns the Stripe account)
Start in the **Sandbox / Test mode**. Test cards don't move real money.

1. **Keys:** Stripe dashboard -> Developers -> API keys -> copy the **Secret key** (`sk_test_...`).
2. **Webhook:** Developers -> Webhooks -> Add destination
   - URL: `https://crawler.studio/api/stripe/webhook`
   - Events (ALL FIVE): `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `checkout.session.completed`, `invoice.paid`
   - Copy the **Signing secret** (`whsec_...`).
3. Put them in the environment (NEVER in chat, never in git):
   - Vercel: Project -> Settings -> Environment Variables: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `SUPABASE_SECRET_KEY` (the webhook needs it to add tests). Then redeploy (upload the folder again).
   - On your Mac (optional): the same lines in `.env.local`.
4. The pricing buttons change from "Coming soon" to "Subscribe".
5. Test: subscribe to Starter with Stripe's test card `4242 4242 4242 4242`, any future date, any CVC. The dashboard rail should show "Crawlers this month: 1,000 left" (Starter). Then buy a one-time 100-customer analysis: the rail should add "+ 100 extra Crawlers" and "renews ...". Then open Manage billing and cancel: it should say "cancelled, active until ...".
   - Failed payment test: in the portal, change the card to `4000 0000 0000 0341` (attaches, then fails when charged), then in Stripe's dashboard open the subscription and use a test clock / "advance time" to the next month.

## Before real money (Live mode)
- Live keys + a live webhook destination (repeat steps 1-3 in Live mode). Finish Stripe's "required task past due" banner first.
- Vercel's free Hobby plan is non-commercial: switch to Pro before taking real payments.
- Add Terms (with the auto-renewal and refund rules), a Privacy page, and a support email. The pricing page already states: renews every month at the price shown until you cancel, cancel any time, keep the plan until the end of the paid month.
- Stripe -> Settings -> Billing -> Subscriptions and emails: turn on the emails for failed payments and upcoming renewals (Stripe sends them).
- Sales tax/VAT: consider Stripe Tax; ask an accountant when sales start.
