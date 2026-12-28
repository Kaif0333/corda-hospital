// node scripts/shots.mjs <outDir> <width> <height> <path[@scroll,scroll..]> ...   (all pages run in parallel)
import { chromium } from "playwright";
const [out, w, h, ...jobs] = process.argv.slice(2);
const base = process.env.BASE ?? "http://localhost:3210";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
await Promise.all(jobs.map(async (job) => {
  const [path, at = "0"] = job.split("@");
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, isMobile: +w < 600, hasTouch: +w < 600 });
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) console.log(`[${path}] ${m.type()}: ${m.text().slice(0, 300)}`); });
  page.on("pageerror", (e) => console.log(`[${path}] PAGEERROR ${e.message.slice(0, 400)}`));
  page.on("response", (r) => { if (r.status() >= 400) console.log(`[${path}] ${r.status()} ${r.url()}`); });
  await page.goto(base + path, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(+(process.env.WARM ?? 1500));
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 1) console.log(`[${path}] overflows sideways by ${over}px`);
  for (const s of at.split(",")) {
    const y = s.endsWith("%") ? await page.evaluate((p) => (document.documentElement.scrollHeight - innerHeight) * p, parseFloat(s) / 100) : s.startsWith("#") ? await page.evaluate((q) => document.querySelector(q).getBoundingClientRect().top + scrollY, s) : +s;
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(s === "0" ? 2200 : 1600);
    await page.screenshot({ path: `${out}/${w}-${path.replace(/\W+/g, "_")}-${s.replace(/\W/g, "")}.png` });
  }
  await page.close();
}));
await browser.close();
