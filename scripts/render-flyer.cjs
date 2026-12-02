// Renders public/brand/flyer/<name>.html to a 2x PNG + a PDF next to it.
// Usage: node scripts/render-flyer.cjs [name]   (default: crawler-ads)
const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const name = process.argv[2] || "crawler-ads";
  const dir = path.join(__dirname, "..", "public", "brand", "flyer");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
  await page.goto("file://" + path.join(dir, name + ".html"));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.locator(".flyer").screenshot({ path: path.join(dir, name + ".png") });
  await page.pdf({ path: path.join(dir, name + ".pdf"), width: "1080px", height: "1350px", printBackground: true, pageRanges: "1" });
  await browser.close();
  console.log("done:", name);
})();
