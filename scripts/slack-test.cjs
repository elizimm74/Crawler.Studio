// Sends one "hello" to every Slack channel you've connected, so you can see each one work.
// Run: npm run slack:test   (reads .env.local; the webhook URLs are secrets and are never printed)
const NAMES = { sales: "#crawler-sales (money)", growth: "#crawler-growth (people)", alerts: "#crawler-alerts (problems)", digest: "#crawler-digest (daily report)" };
(async () => {
  let any = false;
  for (const ch of Object.keys(NAMES)) {
    const url = (process.env[`SLACK_WEBHOOK_${ch.toUpperCase()}`] || process.env.SLACK_WEBHOOK_URL || "").trim();
    if (!url) { console.log(`- ${NAMES[ch]}: no webhook set`); continue; }
    any = true;
    const own = !!process.env[`SLACK_WEBHOOK_${ch.toUpperCase()}`];
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: `:wave: Crawler Pulse test: this is the *${ch}* channel${own ? "" : " (using the shared SLACK_WEBHOOK_URL)"}.` }) });
      console.log(`${r.ok ? "✓" : "✗"} ${NAMES[ch]}: ${r.ok ? "sent" : "Slack said " + r.status}`);
    } catch (e) { console.log(`✗ ${NAMES[ch]}: ${e.message}`); }
  }
  if (!any) console.log("No webhooks found. Add SLACK_WEBHOOK_SALES etc. to .env.local (see docs/pulse.md).");
})();
