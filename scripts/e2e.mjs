// End-to-end checks against a running production server.
//   npm run test:e2e        (builds nothing: run `npm run build` first)
// Uses its own database file, so real bookings are never touched. Suites run side by side.
import AxeBuilder from "@axe-core/playwright";
import { spawn, spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { chromium } from "playwright";

// Name suites to run only those: node scripts/e2e.mjs booking account. Run groups one after another: several browsers and servers together starve each other and time out.
// E2E_PORT changes the port and the database.
const PORT = Number(process.env.E2E_PORT ?? 3220), BASE = `http://localhost:${PORT}`, DB = `data/e2e-${PORT}.db`, only = process.argv.slice(2);
for (const f of ["", "-wal", "-shm"]) rmSync(DB + f, { force: true });
const env = { ...process.env, DATABASE_URL: `file:./${DB}`, STAFF_EMAIL: "desk@e2e.example", STAFF_PASSWORD: "e2e-only-password", ALLOW_HTTP_COOKIES: "1", NODE_ENV: "production" };
const seeded = spawnSync(process.execPath, ["node_modules/tsx/dist/cli.mjs", "scripts/db-setup.ts"], { env, encoding: "utf8" });
if (seeded.status) { console.error(seeded.stderr); process.exit(1); }
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env });
let serverLog = ""; server.stdout.on("data", (d) => (serverLog += d)); server.stderr.on("data", (d) => (serverLog += d));
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + "/api/er")).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }

const opts = process.platform === "win32" ? { channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] } : {};
const browser = await chromium.launch(opts);
// The crawl and the booking, account and staff suites use a browser without WebGL: it is quicker, and proves the site works without 3D.
const plain = await chromium.launch({ ...opts, args: ["--disable-gpu", "--disable-webgl", "--disable-webgl2"] });
const results = [];
const check = (name, ok, detail = "") => { results.push(!!ok); console.log(`${ok ? "pass" : "FAIL"}  ${name}${!ok && detail !== "" ? `  -> ${detail}` : ""}`); };
let ip = 1;
const waiting = new Map(); // requests still open, printed when a suite cannot finish
const stuck = () => [...waiting].filter(([, t]) => Date.now() - t > 3000).slice(0, 8).map(([r, t]) => `${Math.round((Date.now() - t) / 1000)}s ${r.resourceType()} ${r.url().replace(BASE, "").slice(0, 90)}`).join("\n   ");
async function open(o = {}, from = browser) {
  const ctx = await from.newContext({ viewport: { width: 1366, height: 850 }, extraHTTPHeaders: { "x-forwarded-for": `10.0.0.${ip++}` }, ...o });
  const page = await ctx.newPage(); page.problems = [];
  page.setDefaultTimeout(30000); // the first request for a picture compresses it, which is slow when several test servers start together
  page.on("request", (r) => waiting.set(r, Date.now())); for (const done of ["requestfinished", "requestfailed"]) page.on(done, (r) => waiting.delete(r));
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) page.problems.push(`${m.type()}: ${m.text().slice(0, 220)}`); });
  page.on("pageerror", (e) => page.problems.push(`exception: ${e.message.slice(0, 220)}`));
  page.on("response", (r) => { if (r.status() >= 400) page.problems.push(`${r.status()} ${r.url()}`); });
  return page;
}
const flow = (o) => open(o, plain);
// The still version. Phones and tablets show it when they are asked for less motion; a computer also needs its visitor's choice in the header.
const calmly = async (o, from) => { const p = await open({ reducedMotion: "reduce", ...o }, from); await p.addInitScript(() => { try { localStorage.setItem("corda-motion", "less"); } catch { /* a blank page has no storage */ } }); return p; };
const go = (p, path) => p.goto(BASE + path, { waitUntil: "load" });
const freeSlot = async (doctor, skip = 0) => (await (await fetch(`${BASE}/api/slots?doctor=${doctor}`)).json()).flatMap((d) => d.slots).filter((s) => s.free)[skip].at;
const fill = async (p, n = "Asha Test", ph = "98450 11223") => { await p.getByLabel("Full name").fill(n); await p.getByLabel("Phone", { exact: true }).fill(ph); await p.getByLabel("Email").fill("asha@test.example"); };
const refOf = async (p) => (await p.getByRole("status").filter({ hasText: "You are booked" }).locator("strong").first().textContent()).trim();

const suites = {
  async booking() {
    const p = await flow(); await go(p, "/book");
    await p.getByRole("button", { name: "Heart", exact: true }).click();
    await p.getByRole("button", { name: /Meera Nair/ }).click();
    const slot = p.locator("ul button.chip:not([disabled])").filter({ hasText: /am|pm/ }).first(); const label = await slot.textContent(); await slot.click();
    await p.getByRole("button", { name: "Confirm booking" }).click();
    check("booking: empty form shows field errors", await p.getByText("Enter your full name.").isVisible().catch(() => false) || await p.getByText("Enter your full name.").waitFor().then(() => true, () => false));
    await fill(p); await p.getByRole("button", { name: "Confirm booking" }).click();
    const ref = await refOf(p); check("booking: gives a reference", /^CO-[A-Z0-9]{6}$/.test(ref), ref);
    check("booking: confirms the chosen time", (await p.getByRole("status").first().textContent()).includes(label.trim()));
    const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Add to calendar" }).click()]);
    check("booking: calendar file downloads", dl.suggestedFilename() === `corda-${ref}.ics`);
    await go(p, "/account");
    await p.getByLabel("Booking reference").fill(ref); await p.getByLabel("Phone used to book").fill("9000000000"); await p.getByRole("button", { name: "Find it" }).click();
    check("lookup: wrong phone finds nothing", await p.getByText("No booking matches").waitFor().then(() => true, () => false));
    await p.getByLabel("Phone used to book").fill("+91 9845011223"); await p.getByRole("button", { name: "Find it" }).click();
    await p.getByRole("button", { name: "Cancel visit" }).click(); await p.getByRole("button", { name: "Yes, cancel it" }).click();
    check("lookup: visit can be cancelled", await p.getByText(/Reference.*Cancelled\./).waitFor().then(() => true, () => false));
    check("booking: no console problems", !p.problems.length, p.problems.join(" | "));
  },
  async doubleBooking() {
    const at = await freeSlot("vikram-iyer", 3), pages = await Promise.all([flow(), flow(), flow()]);
    await Promise.all(pages.map(async (p, i) => { await go(p, `/book?doctor=vikram-iyer&at=${at}`); await fill(p, `Racer ${i}`); }));
    await Promise.all(pages.map((p) => p.getByRole("button", { name: "Confirm booking" }).click()));
    const out = await Promise.all(pages.map((p) => Promise.race([p.getByRole("heading", { name: "You are booked." }).waitFor().then(() => "won"), p.getByText("Someone just took that time").waitFor().then(() => "lost")]).catch(() => "neither")));
    check("double booking: one wins, others are told", out.sort().join() === "lost,lost,won", out.join());
    const bad = await flow(); await go(bad, `/book?doctor=vikram-iyer&at=${at + 60_000}`); await fill(bad); await bad.getByRole("button", { name: "Confirm booking" }).click();
    check("booking: a made-up time is refused", await bad.getByText("no longer available").waitFor().then(() => true, () => false));
  },
  async account() {
    const p = await flow(), email = `p${Date.now()}@test.example`; await go(p, "/account");
    await p.getByRole("button", { name: "Create account", exact: true }).click();
    await p.getByLabel("Full name").fill("Ravi Test"); await p.getByLabel("Phone", { exact: true }).fill("9880012345"); await p.getByLabel("Email").fill(email); await p.getByLabel("Password").fill("short");
    await p.getByRole("button", { name: "Create my account" }).click();
    check("account: short password is refused", await p.getByText("Use at least 10 characters.").waitFor().then(() => true, () => false));
    await p.getByLabel("Password").fill("a long enough one"); await p.getByRole("button", { name: "Create my account" }).click();
    check("account: greets the new patient", await p.getByRole("heading", { name: "Hello, Ravi." }).waitFor().then(() => true, () => false));
    const at = await freeSlot("lily-rymbai"); await go(p, `/book?doctor=lily-rymbai&at=${at}`);
    check("account: details are filled in", (await p.getByLabel("Email").inputValue()) === email);
    await p.getByRole("button", { name: "Confirm booking" }).click(); const ref = await refOf(p);
    await go(p, "/account"); check("account: visit is listed", await p.getByText(ref).isVisible());
    await go(p, "/staff"); check("security: patients cannot open the staff desk", new URL(p.url()).pathname === "/account", p.url());
    await p.getByRole("button", { name: "Sign out" }).click(); await p.getByRole("heading", { name: "Your visits, in one place." }).waitFor();
    await p.getByLabel("Email").fill(email); await p.getByLabel("Password").fill("wrong password"); await p.locator("form button[type=submit]").first().click();
    check("account: wrong password is refused", await p.getByText("do not match").waitFor().then(() => true, () => false));
    await p.getByLabel("Password").fill("a long enough one"); await p.locator("form button[type=submit]").first().click();
    check("account: signs back in", await p.getByRole("heading", { name: "Hello, Ravi." }).waitFor().then(() => true, () => false));
    check("account: no console problems", !p.problems.length, p.problems.join(" | "));
  },
  async staff() {
    const visitor = await flow(); await go(visitor, "/staff"); check("security: signed-out visitors are sent to sign in", visitor.url().includes("/account?next=/staff"), visitor.url());
    await go(visitor, `/book?doctor=rohan-kapoor&at=${await freeSlot("rohan-kapoor", 1)}`); await fill(visitor, "<b>Desk</b> Visit"); await visitor.getByRole("button", { name: "Confirm booking" }).click(); const ref = await refOf(visitor);
    await go(visitor, "/contact?topic=Insurance%20and%20bills"); await visitor.getByLabel("Full name").fill("Mina Test"); await visitor.getByLabel("Email").fill("mina@test.example"); await visitor.getByLabel("Your message").fill("Does my policy cover this visit?"); await visitor.getByRole("button", { name: "Send message" }).click();
    check("contact: message is accepted", await visitor.getByText("We have your message.").waitFor().then(() => true, () => false));
    const p = await flow(); await go(p, "/account?next=/staff"); await p.getByLabel("Email").fill(env.STAFF_EMAIL); await p.getByLabel("Password").fill(env.STAFF_PASSWORD); await p.locator("form button[type=submit]").first().click();
    await p.waitForURL((u) => u.pathname === "/staff"); await go(p, "/staff?view=all");
    const row = p.locator("li").filter({ hasText: ref }); check("staff: sees the visit, with HTML shown as text", (await row.textContent()).includes("<b>Desk</b> Visit"));
    await row.getByRole("button", { name: "Check in" }).click(); check("staff: can check in", await row.getByText("Checked in.").waitFor().then(() => true, () => false));
    check("staff: sees the message", await p.getByText("Does my policy cover this visit?").isVisible());
    await p.getByRole("button", { name: "Mark as handled" }).first().click(); await p.getByRole("button", { name: "Mark as open" }).first().waitFor();
    await p.getByLabel("Wait in minutes").fill("35"); await p.getByRole("button", { name: "Show this on the site" }).click(); await p.getByText("Emergency wait updated.").waitFor();
    await go(visitor, "/emergency"); check("staff: new wait shows to the public", (await visitor.locator("main").textContent()).includes("35"));
    check("staff: no console problems", !p.problems.length && !visitor.problems.length, [...p.problems, ...visitor.problems].join(" | "));
  },
  async moving() {
    const p = await open(); await go(p, "/"); await p.waitForTimeout(1200);
    const rail = p.getByRole("link", { name: /Arjun Rao/ }).first(); await rail.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); const b = await rail.boundingBox();
    await p.mouse.move(b.x + 150, b.y + 80); await p.mouse.down(); await p.mouse.move(b.x - 120, b.y + 80, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(900);
    check("rail: dragging scrolls and does not open a card", new URL(p.url()).pathname === "/" && (await p.locator("ul.cursor-grab").evaluate((e) => e.scrollLeft)) > 100);
    await rail.click(); check("rail: a plain click still opens the doctor", await p.waitForURL(/arjun-rao/).then(() => true, () => false));
    await p.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Health checks" }).click(); await p.waitForURL(/health-checks/); await p.waitForTimeout(1000);
    check("transition: nothing is left covering the new page", await p.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!e.closest("main"); }));
    check("transition: new page starts at the top", (await p.evaluate(() => scrollY)) < 5);
    await p.getByLabel("Slide to your age").fill("64"); check("health check: age 64 suggests Long view", await p.getByRole("button", { name: /Long view/ }).getAttribute("aria-expanded") === "true");
    await p.keyboard.press("Control+k"); await p.getByRole("combobox").fill("knee"); await p.waitForTimeout(200); await p.keyboard.press("Enter");
    check("search: keyboard opens a result", await p.waitForURL(/bones|singh|rymbai/).then(() => true, () => false), p.url());
    await go(p, "/departments"); await p.getByRole("link", { name: "Show us where it hurts" }).click(); await p.waitForURL(/#finder/); await p.waitForTimeout(1800);
    const top = await p.locator("#finder").evaluate((e) => e.getBoundingClientRect().top); check("finder: link from another page lands on it", Math.abs(top) < 220, top);
    await p.getByRole("button", { name: "Hips and knees" }).click(); await p.getByRole("button", { name: "Cannot stand after a fall" }).click(); check("finder: urgent symptoms point to 112", await p.getByText("This needs help now.").isVisible());
    await p.goBack(); check("history: back works", await p.waitForURL(/departments$/).then(() => true, () => false), p.url());
    const place = () => p.evaluate(() => Math.round(scrollY)), jump = (y) => p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y);
    await p.goto(BASE + "/doctors", { waitUntil: "load" }); await jump(900); await p.waitForTimeout(1500); check("scrolling: moving before the scripts load is not undone", Math.abs((await place()) - 900) < 40, await place());
    const card = p.locator('main a[href^="/doctors/"]').nth(6); await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); const left = await place(); await card.click(); await p.waitForURL(/doctors\/./); await p.waitForTimeout(1000); check("scrolling: a link opens at the top", (await place()) < 5, await place());
    await p.goBack(); await p.waitForURL(/doctors$/); await p.waitForTimeout(1200); check("scrolling: back returns to the same place", Math.abs((await place()) - left) < 60, `${left} -> ${await place()}`);
    check("moving: no console problems", !p.problems.length, p.problems.join(" | "));
  },
  async scenes() {
    const p = await open(); await go(p, "/"); const hero = p.locator("main section").first(), down = (q, n) => q.evaluate((n) => scrollTo({ top: n * innerHeight, behavior: "instant" }), n);
    check("hero: the photograph is there from the start", await hero.locator("img").first().evaluate((e) => e.complete && e.naturalWidth > 0));
    check("hero: the lens is drawn", await p.waitForFunction(() => [...document.querySelectorAll("main section:first-of-type canvas")].some((c) => c.width > 300), null, { timeout: 15000 }).then(() => true, () => false));
    await down(p, 2.3); check("hero: the beating heart takes over", await hero.locator("[data-drawn]").waitFor({ state: "attached", timeout: 15000 }).then(() => true, () => false));
    await p.locator("#finder").evaluate((e) => scrollTo({ top: e.offsetTop, behavior: "instant" })); check("3D: the figure in the finder is drawn", await p.locator("#finder [data-drawn]").waitFor({ state: "attached", timeout: 15000 }).then(() => true, () => false));
    await go(p, "/departments/heart"); await p.getByRole("heading", { name: "Come to us about" }).scrollIntoViewIfNeeded(); await p.getByRole("button", { name: "Look inside" }).click({ timeout: 15000 }); check("3D: the heart on its own page opens", await p.getByRole("button", { name: "Close it" }).getAttribute("aria-pressed") === "true");
    await go(p, "/find-your-way?to=women"); await p.getByRole("button", { name: "Cancer", exact: true }).click(); check("directions: choosing a department changes the way there", await p.getByText("Take a lift to the fourth floor.").isVisible());
    const m = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await go(m, "/"); await down(m, 2.3); check("hero: 3D works at phone size", await m.locator("main section").first().locator("[data-drawn]").waitFor({ state: "attached", timeout: 15000 }).then(() => !m.problems.length, () => false), m.problems.join(" | "));
    check("3D: no console problems", !p.problems.length, p.problems.join(" | "));
  },
  // Windows asks for less motion whenever its window effects are off, often without the visitor knowing. So a computer plays in full and gets a switch.
  async motion() {
    const story = (q) => q.locator("main section").first().evaluate((e) => +(e.offsetHeight / innerHeight).toFixed(2)), p = await open({ reducedMotion: "reduce" }), on = p.getByRole("button", { name: "Turn motion on" }), off = p.getByRole("button", { name: "Turn motion off" });
    const to = (n) => p.evaluate((n) => scrollTo({ top: n * innerHeight, behavior: "instant" }), n), shown = (l) => l.waitFor({ timeout: 10000 }).then(() => true, () => false);
    await go(p, "/"); check("motion: a computer asked for less still gets the whole story", (await shown(off)) && (await story(p)) > 5, await story(p));
    await to(2.3); check("motion: with its beating heart", await p.locator("main section").first().locator("[data-drawn]").waitFor({ state: "attached", timeout: 15000 }).then(() => true, () => false));
    await to(0); await off.click(); check("motion: the switch holds the page still", (await shown(on)) && (await story(p)) < 3, await story(p));
    await p.reload({ waitUntil: "load" }); check("motion: the choice is remembered", (await shown(on)) && (await story(p)) < 3, await story(p));
    await go(p, "/doctors"); await on.click(); await go(p, "/"); check("motion: and can be taken back on any page", (await shown(off)) && (await story(p)) > 5, await story(p));
    check("motion: no console problems", !p.problems.length, p.problems.join(" | "));
    const usual = await open(); await go(usual, "/"); check("motion: no switch where nothing asks for less", (await story(usual)) > 5 && !(await usual.getByRole("button", { name: /Turn motion/ }).count()), await story(usual));
    for (const [name, viewport] of [["phone", { width: 390, height: 844 }], ["tablet", { width: 820, height: 1180 }], ["tablet on its side", { width: 1180, height: 820 }]]) {
      const touch = { viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, asked = await open({ ...touch, reducedMotion: "reduce" }), full = await open(touch); await Promise.all([go(asked, "/"), go(full, "/")]);
      check(`motion: a ${name} follows its own setting and has no switch`, (await story(asked)) < 3 && (await story(full)) > 5 && !(await asked.getByRole("button", { name: /Turn motion/ }).count()), `${await story(asked)} and ${await story(full)}`); await Promise.all([asked, full].map((q) => q.context().close()));
    }
  },
  async calm() {
    const p = await calmly(); await go(p, "/"); await p.waitForTimeout(1500);
    await p.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Doctors" }).click(); check("reduced motion: links work", await p.waitForURL(/doctors/).then(() => true, () => false));
    check("reduced motion: no console problems", !p.problems.length, p.problems.join(" | "));
    const b = await chromium.launch({ ...opts, args: ["--disable-gpu", "--disable-webgl", "--disable-webgl2", "--disable-software-rasterizer"] }), q = await b.newPage(), bad = []; q.on("pageerror", (e) => bad.push(e.message));
    await q.goto(BASE + "/", { waitUntil: "load" }); await q.locator("#finder").scrollIntoViewIfNeeded(); const seen = async (l) => { for (let i = 0; i < 60; i++) { if (await l.evaluate((e) => e.complete && e.naturalWidth > 0 && getComputedStyle(e).opacity === "1")) return true; await q.waitForTimeout(250); } return false; };
    check("no WebGL: pictures stand in for the 3D and nothing crashes", !bad.length && (await seen(q.locator("#finder img").first())) && (await seen(q.locator("main section").first().locator("img").first())), bad.join(" | ")); await b.close();
    // Someone may submit before the scripts have loaded. What they typed must not end up in the address or the server log.
    const early = await open({ javaScriptEnabled: false }); await go(early, "/account"); await early.locator("input[type=password]").fill("typed-too-early"); const [sent] = await Promise.all([early.waitForResponse((r) => r.request().isNavigationRequest()), early.locator("form:has(input[type=password]) button[type=submit]").click()]); await early.waitForLoadState();
    check("security: a form sent before scripts load keeps the password out of the address", sent.request().method() === "POST" && !early.url().includes("typed-too-early") && sent.status() < 500, `${sent.request().method()} ${sent.status()} ${early.url()}`);
    const js = await open({ javaScriptEnabled: false }); await go(js, "/departments/heart"); check("no JavaScript: department content is readable", await js.getByRole("heading", { name: "What we do here" }).isVisible());
  },
  async pages() {
    const urls = [...(await (await fetch(BASE + "/sitemap.xml")).text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    const list = [...new Set([...urls, "/account"])].filter((u, i, a) => !/^\/(departments|doctors|journal)\/./.test(u) || a.findIndex((x) => x.split("/")[1] === u.split("/")[1] && x.split("/")[2]) === i || u.startsWith("/departments/"));
    const links = new Set(), titles = new Map(), jobs = list.flatMap((u) => [[u, 1366], [u, 360]]); const problems = [], wide = [], heads = [], a11y = [];
    await Promise.all(Array.from({ length: 7 }, async () => {
      for (let j; (j = jobs.shift()); ) {
        const [u, width] = j, p = await calmly({ viewport: { width, height: 800 }, isMobile: width < 600, hasTouch: width < 600 }, plain);
        const r = await go(p, u); await p.waitForTimeout(350);
        const o = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll("h1").length, title: document.title, links: [...document.querySelectorAll("a[href]")].filter((a) => a.origin === location.origin).map((a) => a.pathname + a.search + a.hash), imgs: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.currentSrc).map((i) => i.currentSrc), alt: [...document.images].filter((i) => !i.hasAttribute("alt")).length }));
        if (r.status() !== 200 || p.problems.length || o.imgs.length || o.alt) problems.push(`${u}@${width}: ${r.status()} ${[...p.problems, ...o.imgs].join(" | ")}`);
        if (o.over > 1) wide.push(`${u}@${width} +${o.over}px`); if (o.h1 !== 1) heads.push(`${u}: ${o.h1}`); titles.set(u, o.title); o.links.forEach((l) => links.add(l));
        const axe = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        for (const v of axe.violations) a11y.push(`${u}@${width} ${v.id} x${v.nodes.length}: ${v.nodes[0].target} ${v.id === "color-contrast" ? v.nodes[0].any[0]?.message?.slice(0, 130) : ""}`);
        await p.context().close();
      }
    }));
    check(`pages: ${list.length} pages load cleanly at 1366 and 360 px`, !problems.length, "\n   " + problems.join("\n   ")); check("pages: nothing scrolls sideways", !wide.length, wide.join(", ")); check("pages: one main heading each", !heads.length, heads.join(", "));
    check("pages: titles are unique", new Set(titles.values()).size === titles.size); check("accessibility: no WCAG A or AA violations found by axe", !a11y.length, "\n   " + a11y.join("\n   "));
    const cache = new Map(), dead = []; await Promise.all([...links].map(async (l) => { const [path, hash] = l.split("#"); if (!cache.has(path)) cache.set(path, fetch(BASE + path).then(async (r) => [r.status, await r.text()])); const [s, t] = await cache.get(path); if (s !== 200) dead.push(`${l} ${s}`); else if (hash && !t.includes(`id="${hash}"`)) dead.push(`${l} has no such section`); }));
    check(`links: all ${links.size} internal links lead somewhere`, !dead.length, dead.join(", "));
    check("missing pages return 404", (await fetch(BASE + "/nope")).status === 404 && (await fetch(BASE + "/doctors/nope")).status === 404);
    const h = (await fetch(BASE + "/")).headers; check("security headers are sent", ["content-security-policy", "x-content-type-options", "referrer-policy"].every((k) => h.get(k)));
  },
};
const started = Date.now();
// Two rounds. The 3D suites get the graphics card to themselves, or their timing would say more about the machine than the site.
const run = (names) => Promise.all(names.filter((k) => !only.length || only.includes(k)).map((k) => suites[k]().catch((e) => check(`${k}: finished`, false, e.message.split("\n").slice(0, 3).join(" ") + "\n   " + stuck()))));
const heavy = ["moving", "scenes", "motion", "calm"];
await run(heavy);
await browser.close(); // its 3D pages would otherwise keep rendering and slow down the next round
await run(Object.keys(suites).filter((k) => !heavy.includes(k)));
await plain.close(); server.kill();
if (/error/i.test(serverLog)) { check("server: no errors logged", false, serverLog.slice(-900)); } else check("server: no errors logged", true);
console.log(`\n${results.filter(Boolean).length} of ${results.length} checks passed in ${Math.round((Date.now() - started) / 1000)}s`);
process.exit(results.every(Boolean) ? 0 : 1);
