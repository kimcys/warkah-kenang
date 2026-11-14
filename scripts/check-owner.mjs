// Isolated UI fixtures; real backend verification is separate in check-owner-backend.mjs.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { installFixture } from "./design-review/fixture.mjs";
const { chromium } = await import(process.env.WARKAH_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.OWNER_BASE || "http://127.0.0.1:5186", out = process.env.OWNER_OUT || "/private/tmp/warkah-step02/browser";
assert.match(base, /^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/); await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.WARKAH_CHROME });
const layouts = [], checks = [];
async function setup(profile, width = 1440, lang = "ms", size = "normal") {
  const context = await browser.newContext({ viewport: { width, height: 1000 } });
  await context.route("**/*", (route) => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await context.addInitScript(({ lang, size }) => { localStorage.setItem("kenang-lang", lang); localStorage.setItem("kenang-text", size === "large" ? "large" : "normal"); localStorage.setItem("kenang-sound", "off"); }, { lang, size });
  const fixture = await installFixture(context, profile), page = await context.newPage(), errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return { context, page, fixture, errors };
}
async function measure(page, label, meta, errors) {
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (overflow > 1) {
    await page.screenshot({ path: `${out}/overflow-${label}.png`, fullPage: true });
    console.log(JSON.stringify(await page.locator("body *").evaluateAll((elements) => elements.map((el) => ({ tag: el.tagName, cls: el.className, right: el.getBoundingClientRect().right, width: el.getBoundingClientRect().width, overflow: getComputedStyle(el).overflowX })).filter((r) => r.right > innerWidth + 1 && r.width > 0).slice(0, 25))));
  }
  assert.ok(overflow <= 1, `${label} overflow ${overflow} ${JSON.stringify(meta)}`); assert.deepEqual(errors, []);
  layouts.push({ label, ...meta, overflow, scriptErrors: errors.length });
}
try {
  for (const width of [390, 1440]) for (const lang of ["ms", "en"]) for (const size of ["normal", "large", "200"]) {
    const { context, page, errors } = await setup("couple", width, lang, size);
    for (const [path, label, ready] of [["/app", "events", ".wk-event-card"], ["/app/edit/review-wedding?event=review-akad&editTab=details", "details", ".ed-tabs"], ["/app/edit/review-wedding?event=review-akad&editTab=look", "appearance", ".ed-palettes"], ["/app/edit/review-wedding?event=review-akad&editTab=events", "events-editor", ".ed-event"]]) {
      await page.goto(base + path); await page.locator(ready).first().waitFor();
      if (size === "200") await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await measure(page, label, { width, lang, size }, errors);
      if (size === "normal") {
        if (width === 1440 && label !== "events") await page.frameLocator(".pv-frame").locator(".ho, .env").first().waitFor({ state: "attached" });
        await page.screenshot({ path: `${out}/${width}-${lang}-${label}.png`, fullPage: true });
      }
      if (label === "appearance") {
        assert.equal(await page.locator('.ed-palettes input[type="radio"]').last().inputValue(), "custom");
        assert.equal(await page.locator('.ed-palettes input[type="radio"]').count(), 14);
      }
      if (label === "details") assert.equal(await page.locator('[role="tab"]').first().evaluate((el) => getComputedStyle(el).whiteSpace), "nowrap");
    }
    await context.close();
  }
  // Empty states, final sign-in and each real wizard step at phone/desktop widths.
  for (const width of [390, 1440]) {
    const s = await setup("signin", width, "en"); await s.page.goto(base + "/app"); await s.page.locator("#sign-email").waitFor(); await measure(s.page, "signin", { width }, s.errors); await s.page.screenshot({ path: `${out}/${width}-signin.png`, fullPage: true }); await s.context.close();
    const w = await setup("wizard", width, "en"); await w.page.goto(base + "/app"); await w.page.locator(".wk-owner-empty").waitFor(); await measure(w.page, "empty", { width }, w.errors);
    await w.page.getByRole("button", { name: "Create a free event", exact: true }).click();
    await w.page.locator("#create-partner1").fill("Very long partner name 林美玲 ".repeat(2)); await w.page.locator("#create-partner2").fill("திருமண விழா");
    await measure(w.page, "wizard-1", { width }, w.errors); await w.page.getByRole("button", { name: "Next", exact: true }).click();
    await w.page.locator("#create-eventName").fill("Tea Ceremony 敬茶 & Reception"); await measure(w.page, "wizard-2", { width }, w.errors);
    await w.page.getByRole("button", { name: "Next", exact: true }).click(); await w.page.locator("#create-weddingDate").fill("2027-02-14"); await measure(w.page, "wizard-3", { width }, w.errors);
    await w.page.getByRole("button", { name: "Next", exact: true }).click(); await measure(w.page, "wizard-4", { width }, w.errors);
    assert.equal(await w.page.locator(".wk-create-steps li").count(), 4); await w.context.close();
  }
  const nav = await setup("couple", 390);
  await nav.page.goto(base + "/app"); await nav.page.locator(".wk-event-card").first().getByRole("link", { name: "Buka dashboard majlis", exact: true }).click();
  await nav.page.waitForURL((u) => u.pathname === "/review-event/admin"); await nav.page.locator(".wk-owner-rail").waitFor();
  await nav.page.locator('.wk-owner-sections a[href$="tab=semakan"]').click(); await nav.page.locator("#owner-event").selectOption("review-akad");
  await nav.page.waitForURL((u) => u.pathname === "/review-akad/admin" && u.searchParams.get("tab") === "semakan");
  await nav.page.locator(".wk-owner-actions a").first().click(); await nav.page.getByRole("tab", { name: "Rupa", exact: true }).click(); await nav.page.locator("#owner-event").selectOption("review-event");
  await nav.page.waitForURL((u) => u.pathname === "/app/edit/review-wedding" && u.searchParams.get("event") === "review-event" && u.searchParams.get("editTab") === "look");
  await nav.page.locator(".ed-palettes").waitFor();
  assert.equal(await nav.page.locator('.wk-owner-actions a[target="_blank"]').count(), 1);
  await nav.context.close(); checks.push("canonical routes and section-preserving event switching");

  // Failed names stay visible after a successful theme change; retry uses the same names.
  const failure = await setup("couple"); let failNames = true;
  await failure.context.route("**/api/weddings/review-wedding", (route) => {
    const body = route.request().postDataJSON();
    if (route.request().method() === "PATCH" && body?.partner1 && failNames) { failNames = false; return route.fulfill({ status: 503, json: { error: "internal" } }); }
    return route.fallback();
  });
  await failure.page.goto(base + "/app/edit/review-wedding?event=review-event&editTab=details");
  await failure.page.getByLabel("Panggilan pengantin 1", { exact: true }).fill("Draft 林"); await failure.page.getByLabel("Panggilan pengantin 2", { exact: true }).click();
  await failure.page.locator('.wk-save[data-state="error"]').waitFor(); await failure.page.getByRole("tab", { name: "Rupa", exact: true }).click();
  await failure.page.locator('input[name="guest-palette"]').nth(1).check();
  await failure.page.locator('.wk-save[data-state="error"]').waitFor(); assert.equal(failure.fixture.wedding.partner1, "Aiman");
  await failure.page.locator(".wk-save button").click(); await failure.page.locator('.wk-save[data-state="saved"]').waitFor(); assert.equal(failure.fixture.wedding.partner1, "Draft 林");
  await failure.page.getByRole("tab", { name: "Butiran", exact: true }).click(); assert.equal(await failure.page.getByLabel("Panggilan pengantin 1", { exact: true }).inputValue(), "Draft 林");
  let failUploads = true;
  await failure.context.route("**/api/events/review-event", (route) => {
    const body = route.request().postDataJSON();
    if (route.request().method() === "PATCH" && body?.acceptingUploads === false && failUploads) { failUploads = false; return route.fulfill({ status: 503, json: { error: "internal" } }); }
    return route.fallback();
  });
  await failure.page.getByRole("tab", { name: "Acara", exact: true }).click();
  const event = failure.page.locator('[data-event-slug="review-event"]'); await event.getByText("Pautan & pilihan majlis", { exact: true }).click();
  await event.locator('input[type="checkbox"]').uncheck(); await failure.page.locator('.wk-save[data-state="error"]').waitFor();
  await failure.page.locator(".wk-owner-header .lang").getByRole("button", { name: "EN", exact: true }).click();
  await failure.page.getByRole("tab", { name: "Events", exact: true }).waitFor();
  const kept = failure.page.locator('[data-event-slug="review-event"]'); await kept.getByText("Event link & options", { exact: true }).click();
  assert.equal(await kept.locator('input[type="checkbox"]').isChecked(), false);
  await failure.page.locator('.wk-save[data-state="error"] button').click(); await failure.page.locator('.wk-save[data-state="saved"]').waitFor();
  assert.equal(failure.fixture.wedding.events[0].acceptingUploads, false);
  await failure.context.close(); checks.push("failed save survives unrelated success, language changes and retained-value retry");

  // Auth uses real handlers with a deferred mock receipt; automatic/manual overlap sends once.
  const auth = await setup("signin"); let verified = false, verifyCalls = 0, release;
  await auth.page.clock.install();
  const gate = new Promise((resolve) => { release = resolve; });
  await auth.context.route("**/api/auth/me", (route) => route.fulfill({ json: { user: verified ? { id: "review-owner", email: "couple@example.test", role: "couple" } : null } }));
  await auth.context.route("**/api/auth/otp/verify", async (route) => { verifyCalls++; if (verifyCalls === 1) { await gate; return route.fulfill({ status: 400, json: { error: "too_many_attempts" } }); } verified = true; return route.fulfill({ json: { user: { id: "review-owner", email: "couple@example.test", role: "couple" } } }); });
  await auth.page.goto(base + "/app/edit/review-wedding?event=review-akad&editTab=look&returnTab=semakan");
  await auth.page.locator(".lang").getByRole("button", { name: "EN", exact: true }).click();
  await auth.page.waitForFunction(() => document.documentElement.lang === "en");
  assert.match(await auth.page.locator(".wk-signin-body .wk-owner-lead").innerText(), /Enter your email/);
  await auth.page.locator(".lang").getByRole("button", { name: "BM", exact: true }).click();
  await auth.page.waitForFunction(() => document.documentElement.lang === "ms");
  await auth.page.locator("#sign-email").fill("couple@example.test"); await auth.page.getByRole("button", { name: "Hantar kod", exact: true }).click();
  await auth.page.locator("#sign-code").fill("111111");
  await auth.page.locator(".wk-signin-form").evaluate((form) => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  await auth.page.waitForTimeout(100); assert.equal(verifyCalls, 1); release();
  await auth.page.locator('.wk-status[role="alert"]').filter({ hasText: "Kod baharu diperlukan" }).waitFor();
  assert.equal(await auth.page.locator("#sign-code").isDisabled(), true);
  await auth.page.clock.runFor(61_000); await auth.page.getByRole("button", { name: "Hantar kod baharu", exact: true }).click();
  await auth.page.locator("#sign-code").fill("222222"); await auth.page.locator(".ed-palettes").waitFor();
  assert.equal(new URL(auth.page.url()).searchParams.get("event"), "review-akad"); assert.equal(new URL(auth.page.url()).searchParams.get("returnTab"), "semakan");
  await auth.context.close(); checks.push("OTP overlap protection, resend, locked-code errors and requested authorized destination");

  const busyCreate = await setup("wizard"); let createCalls = 0, releaseCreate, requestedCreate;
  const createGate = new Promise((resolve) => { releaseCreate = resolve; }), arrivedCreate = new Promise((resolve) => { requestedCreate = resolve; });
  await busyCreate.context.route("**/api/weddings", async (route) => { if (route.request().method() === "POST") { createCalls++; requestedCreate(); await createGate; } return route.fallback(); });
  await busyCreate.page.goto(base + "/app"); await busyCreate.page.getByRole("button", { name: "Cipta majlis percuma", exact: true }).click();
  await busyCreate.page.locator("#create-partner1").fill("Draft 林"); await busyCreate.page.locator("#create-partner2").fill("Draft தமிழ்");
  await busyCreate.page.getByRole("button", { name: "Seterusnya", exact: true }).click(); await busyCreate.page.locator("#create-eventName").fill("Draft 敬茶");
  await busyCreate.page.getByRole("button", { name: "Seterusnya", exact: true }).click(); await busyCreate.page.locator("#create-weddingDate").fill("2027-02-14");
  await busyCreate.page.getByRole("button", { name: "Seterusnya", exact: true }).click(); await busyCreate.page.getByRole("button", { name: "Cipta majlis percuma", exact: true }).click();
  await arrivedCreate; await busyCreate.page.locator(".lang").getByRole("button", { name: "EN", exact: true }).click();
  await busyCreate.page.waitForFunction(() => document.documentElement.lang === "en");
  await busyCreate.page.locator(".wk-create-form").evaluate((form) => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  assert.equal(createCalls, 1); releaseCreate(); await busyCreate.page.waitForURL((u) => u.pathname.endsWith("/admin"));
  await busyCreate.context.close(); checks.push("language switching cannot submit a second wedding while creation is pending");

  const legacy = await setup("legacy");
  await legacy.page.goto(base + "/papan");
  await legacy.page.evaluate(() => { window.__reviewLegacy.whenAuth = async () => null; window.__reviewLegacy.signIn = async () => { window.__googleCalls = (window.__googleCalls || 0) + 1; }; history.pushState({}, "", "/studio"); dispatchEvent(new PopStateEvent("popstate")); });
  await legacy.page.locator(".wk-signin").waitFor();
  await legacy.page.locator(".lang").getByRole("button", { name: "EN", exact: true }).click();
  await legacy.page.getByRole("button", { name: "Sign in with Google", exact: true }).click();
  await legacy.page.waitForFunction(() => window.__googleCalls === 1);
  assert.equal(await legacy.page.evaluate(() => window.__googleCalls), 1); assert.deepEqual(legacy.errors, []);
  await legacy.context.close(); checks.push("legacy Studio keeps the mounted sign-in view and existing Google handler");

  await writeFile(out + "/results.json", JSON.stringify({ fixtureOnly: true, backendWrites: false, layouts, checks }, null, 2));
  console.log(JSON.stringify({ layoutStates: layouts.length, checks, scriptErrors: 0, horizontalOverflow: 0, out }));
} finally { await browser.close(); }
