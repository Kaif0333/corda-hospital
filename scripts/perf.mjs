// Frame rate, blocking time and paint times on a running site.  BASE=http://localhost:3000 node scripts/perf.mjs
import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:3000";
const b = await chromium.launch(process.platform === "win32" ? { channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] } : {});
for (const [w, h, dpr] of [[1440, 900, 1], [1440, 900, 1.5], [390, 844, 3]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  await p.addInitScript(() => { window.__long = []; window.__lcp = 0; window.__cls = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lcp = Math.round(e.startTime)))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: "layout-shift", buffered: true }); });
  const t0 = Date.now(); await p.goto(base + "/", { waitUntil: "load" }); await p.waitForFunction(() => [...document.querySelectorAll("main section:first-of-type canvas")].some((c) => c.width > 300), null, { timeout: 20000 }); const deep = Date.now() - t0; await p.waitForTimeout(700);
  const fps = () => p.evaluate(() => new Promise((r) => { let n = 0; const s = performance.now(); const f = () => { n++; const d = performance.now() - s; if (d < 1500) requestAnimationFrame(f); else r(Math.round((n * 1000) / d)); }; requestAnimationFrame(f); }));
  const out = { hero: await fps() }; const early = await p.evaluate(() => ({ lcp: window.__lcp, cls: +window.__cls.toFixed(3), long: window.__long }));
  for (const [name, pos] of [["heart", [0, 2.3]], ["opened", [0, 4.2]], ["finder", [1, 0]], ["departments", [2, 0.3]], ["theatre", [3, 0.4]], ["visit", [6, 1.3]], ["closing", [9, 0]]]) { await p.evaluate(([i, f]) => { const e = document.querySelectorAll("main section")[i]; scrollTo({ top: e.getBoundingClientRect().top + scrollY + f * innerHeight, behavior: "instant" }); }, pos); await p.waitForTimeout(1600); out[name] = await fps(); }
  console.log(`${w}x${h}@${dpr}  lens ready ${deep} ms, LCP ${early.lcp} ms, CLS ${early.cls}, fps ${JSON.stringify(out)}, long tasks ${JSON.stringify(early.long)}`); await p.close();
}
await b.close();
