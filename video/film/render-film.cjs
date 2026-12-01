// Renders video/film/film.html into an mp4.
//   node video/film/render-film.cjs --stills 0,1.5,3.3,4.6   -> stills in video/film/out/stills/
//   node video/film/render-film.cjs                          -> video/film/out/film-silent.mp4 (+ events.json for audio.py)
// Motion blur: every 60fps frame is 8 sub-frames blended together (ffmpeg tmix),
// so fast moves look smooth instead of jumping. 4 sub-frames leave ghost copies.
const { chromium } = require("playwright");
const { spawnSync } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");

const FPS = Number(process.env.FPS || 60), SUB = Number(process.env.SUB || 8);
// PAGE = another film page (e.g. ../promo/promo.html), NAME = prefix for its output files
const PAGE = path.resolve(__dirname, process.env.PAGE || "film.html"), NAME = process.env.NAME || "film";
const OUT = path.join(__dirname, "out");
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => { console.error("PAGE ERROR:", e.message); process.exit(1); });
  await page.goto("file://" + PAGE);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 30000 });
  const stage = page.locator("#stage");
  const shot = async (t, file, q = 90) => { await page.evaluate((t) => window.seek(t), t); await stage.screenshot({ path: file, type: "jpeg", quality: q }); };

  const i = process.argv.indexOf("--stills");
  if (i > 0) {
    const dir = path.join(OUT, NAME === "film" ? "stills" : NAME + "-stills"); fs.mkdirSync(dir, { recursive: true });
    for (const t of process.argv[i + 1].split(",").map(Number)) await shot(t, path.join(dir, `t${t.toFixed(2)}.jpg`));
    console.log("stills in", dir); await browser.close(); return;
  }

  const duration = await page.evaluate(() => window.DURATION);
  fs.writeFileSync(path.join(OUT, NAME === "film" ? "events.json" : NAME + "-events.json"), JSON.stringify(await page.evaluate(() => ({ events: window.EVENTS, songOffset: window.SONG_OFFSET, duration: window.DURATION })), null, 1));
  const frames = fs.mkdtempSync(path.join(os.tmpdir(), "film-"));
  const total = Math.round(duration * FPS) * SUB;
  const t0 = Date.now();
  // Sub-frames are spread over half a frame (a 180-degree film shutter) ending on the frame's own time.
  for (let n = 0; n < total; n++) {
    const f = Math.floor(n / SUB), k = n % SUB;
    const t = f / FPS - (SUB - 1 - k) * (0.5 / FPS / SUB);
    await shot(Math.max(0, t), path.join(frames, String(n).padStart(6, "0") + ".jpg"), 94);
    if (n % 480 === 0) console.log(`${n}/${total} sub-frames, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await browser.close();
  const out = path.join(OUT, NAME + "-silent.mp4");
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS * SUB), "-i", path.join(frames, "%06d.jpg"),
    "-vf", `tmix=frames=${SUB},select='eq(mod(n\\,${SUB})\\,${SUB - 1})',setpts=N/${FPS}/TB`, "-r", String(FPS),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "slow", out], { stdio: "inherit" });
  fs.rmSync(frames, { recursive: true, force: true });
  if (r.status !== 0) process.exit(r.status);
  console.log("wrote", out);
})();
