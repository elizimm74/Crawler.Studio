// Renders the paid X ads in public/brand/flyer/x-ad.html: 3 versions x 2 sizes -> public/brand/flyer/x-ads/*.png
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
(async () => {
  const dir = path.join(__dirname, "..", "public", "brand", "flyer");
  fs.mkdirSync(path.join(dir, "x-ads"), { recursive: true });
  const b = await chromium.launch();
  for (const s of ["wide", "square"]) for (const v of ["a", "b", "c"]) {
    const [w, h] = s === "wide" ? [1200, 628] : [1080, 1080];
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await p.goto(`file://${dir}/x-ad.html?v=${v}&s=${s}`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.locator(".ad").screenshot({ path: path.join(dir, "x-ads", `crawler-x-${v}-${s}.png`) });
    await p.close();
  }
  await b.close(); console.log("done");
})();
