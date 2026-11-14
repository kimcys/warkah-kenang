// Browser regression checks against a loopback Vite dev server; no API/store/customer writes.
// Use an existing Playwright installation: see docs/redesign-implementation/foundation.md.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const { chromium } = await import(process.env.WARKAH_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.FOUNDATION_BASE || "http://127.0.0.1:5186";
assert.match(base, /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/);
const out = resolve(process.env.FOUNDATION_OUT || "/private/tmp/warkah-foundation/components");
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.env.WARKAH_CHROME ? { executablePath: process.env.WARKAH_CHROME } : {}) });
const results = [], receipts = [];
try {
  for (const width of [390, 1440]) for (const lang of ["ms", "en"]) for (const large of [false, true]) for (const reduced of [false, true]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: reduced ? "reduce" : "no-preference" });
    await context.route("**/*", (route) => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    await context.route("**/api/**", (route) => { throw new Error(`Unexpected API request: ${route.request().url()}`); });
    await context.addInitScript(({ lang, large }) => {
      localStorage.setItem("kenang-lang", lang); localStorage.setItem("kenang-text", large ? "large" : "normal"); localStorage.setItem("kenang-sound", "off");
    }, { lang, large });
    const page = await context.newPage(), errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${base}/papan?foundation`);
    await page.locator(".wk-foundation").waitFor();
    await page.evaluate(() => document.fonts.ready);
    const name = page.locator("#foundation-name");
    await page.locator('form button[type="submit"]').click();
    assert.equal(await name.getAttribute("aria-invalid"), "true");
    assert.equal(await name.evaluate((el) => document.activeElement === el), true);
    assert.match(await name.getAttribute("aria-describedby"), /foundation-name-error/);
    await name.fill("Foundation review");
    assert.equal(await name.getAttribute("aria-invalid"), "false");
    assert.equal(await name.evaluate((el) => el.labels[0].textContent.length > 0 && el.validity.valid), true);
    await page.locator('form button[type="submit"]').click();
    assert.equal(await page.locator("form .wk-status").getAttribute("data-tone"), "ok");
    await page.locator("#foundation-caption").fill("Long caption 中文 திருமண. ".repeat(12));
    assert.equal(await page.locator("#foundation-caption").inputValue(), "Long caption 中文 திருமண. ".repeat(12));

    const opener = page.getByRole("button", { name: lang === "ms" ? "Buka dialog" : "Open dialog", exact: true });
    await opener.click();
    const dialog = page.getByRole("dialog"); await dialog.waitFor();
    assert.equal(await dialog.evaluate((el) => el.contains(document.activeElement)), true);
    await page.keyboard.press("Shift+Tab");
    assert.equal(await dialog.evaluate((el) => el.contains(document.activeElement)), true);
    await page.keyboard.press("Escape");
    assert.equal(await opener.evaluate((el) => el === document.activeElement), true);
    assert.equal(await dialog.count(), 0);

    const menu = page.locator(".wk-menu > button");
    await menu.focus(); await page.keyboard.press("ArrowDown");
    const items = page.getByRole("menuitem");
    assert.equal(await items.nth(0).evaluate((el) => document.activeElement === el), true);
    await page.keyboard.press("ArrowDown");
    assert.equal(await items.nth(2).evaluate((el) => document.activeElement === el), true);
    await page.keyboard.press("Home");
    assert.equal(await items.nth(0).evaluate((el) => document.activeElement === el), true);
    await page.keyboard.press("Escape");
    assert.equal(await menu.getAttribute("aria-expanded"), "false");
    assert.equal(await menu.evaluate((el) => document.activeElement === el), true);
    await menu.click(); await name.click();
    assert.equal(await menu.getAttribute("aria-expanded"), "false");

    const contract = await page.evaluate(async () => {
      const { uiButton, uiField, uiStatus, uiSaveIndicator, uiDialog, uiMenu } = await import("/src/lib/ui.js");
      const root = document.createElement("div"); root.className = "wk-ui"; root.dataset.eventTheme = ""; root.style.setProperty("--ink", "#254832");
      document.body.append(root);
      let clicks = 0;
      const button = uiButton({ label: "Save", variant: "primary", onClick: () => clicks++ }); root.append(button);
      button.update({ busy: true }); button.click(); button.update({ busy: false, disabled: true }); button.click();
      button.update({ disabled: false }); button.click();
      const eventColour = getComputedStyle(button).backgroundColor;
      const field = uiField({ label: '<img src=x onerror="alert(1)">', as: "textarea", value: "Keep my draft" }); root.append(field.el);
      field.setError("Needs attention"); field.setError();
      const status = uiStatus({ message: '<img src=x onerror="alert(1)">' }); root.append(status.el);
      const retry = uiSaveIndicator({ state: "error", onRetry: () => retry.update("saving") }); root.append(retry.el);
      retry.el.querySelector("button").focus(); retry.el.querySelector("button").click();
      const saveState = retry.el.dataset.state;
      const focusAfterRetry = document.activeElement.className;
      const transform = document.createElement("span"); transform.className = "tw-translate-x-1"; root.append(transform);
      // This class is deliberately present in the production-source component review below.
      const translation = getComputedStyle(transform).transform;
      root.style.cssText += ";position:fixed;left:4px;top:4px";
      const edgeMenu = uiMenu({ label: "Edge", items: [{ label: "A longer menu option" }] }); root.append(edgeMenu.el);
      edgeMenu.open(); const leftBounds = edgeMenu.el.querySelector('[role="menu"]').getBoundingClientRect();
      const leftFits = leftBounds.left >= 7 && leftBounds.right <= innerWidth - 7;
      edgeMenu.close(); root.style.left = "auto"; root.style.right = "4px"; edgeMenu.open();
      const rightBounds = edgeMenu.el.querySelector('[role="menu"]').getBoundingClientRect();
      const rightFits = rightBounds.left >= 7 && rightBounds.right <= innerWidth - 7; edgeMenu.destroy();
      let closeCount = 0;
      const testDialog = uiDialog({ title: "Lifecycle", onClose: () => closeCount++ }); testDialog.open(); testDialog.close(); testDialog.open(); testDialog.destroy();
      await new Promise((r) => setTimeout(r, 20));
      const result = { clicks, eventColour, valid: field.input.validity.valid, draft: field.input.value, injectedTags: root.querySelectorAll("img").length,
        saveState, focusAfterRetry, closeCount, translation, leftFits, rightFits, legacyFont: getComputedStyle(document.body).fontFamily,
        large: document.documentElement.hasAttribute("data-large"), language: document.documentElement.lang,
        fontLoaded: document.fonts.check('400 16px "Plus Jakarta Sans"'), animation: getComputedStyle(document.querySelector(".wk-progress > i")).animationName };
      root.remove(); return result;
    });
    assert.equal(contract.clicks, 1); assert.equal(contract.eventColour, "rgb(37, 72, 50)", JSON.stringify(contract));
    assert.equal(contract.valid, true); assert.equal(contract.draft, "Keep my draft"); assert.equal(contract.injectedTags, 0);
    assert.equal(contract.saveState, "saving"); assert.equal(contract.focusAfterRetry, "wk-save-message"); assert.equal(contract.closeCount, 2);
    assert.notEqual(contract.translation, "none"); assert.match(contract.legacyFont, /Jost/);
    assert.ok(contract.leftFits && contract.rightFits);
    assert.equal(contract.large, large); assert.equal(contract.language, lang); assert.equal(contract.fontLoaded, true);
    assert.equal(contract.animation, reduced ? "none" : "wk-ind");
    // App preference uses the same existing key/attribute as the OS-reduced path.
    await page.evaluate(async () => (await import("/src/lib/motion.js")).setReducedMotion(true));
    assert.equal(await page.locator(".wk-progress > i").evaluate((el) => getComputedStyle(el).animationName), "none");
    await page.evaluate(async () => (await import("/src/lib/motion.js")).setReducedMotion(false));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, `Horizontal overflow ${width}/${lang}/${large}/${reduced}: ${overflow}`);
    assert.deepEqual(errors, []);
    if (lang === "en" && !large && !reduced) await page.screenshot({ path: `${out}/${width}-foundation.png`, fullPage: true });
    results.push({ width, lang, large, reduced, overflow, errors, contract });
    await context.close();
  }
  const demo = JSON.parse(await readFile(new URL("../events/demo.json", import.meta.url), "utf8"));
  for (const scenario of ["pending", "approved", "reduced", "queued", "demo"]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: scenario === "reduced" ? "reduce" : "no-preference" });
    await context.route("**/*", (route) => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    await context.addInitScript(() => { localStorage.setItem("kenang-lang", "ms"); localStorage.setItem("kenang-sound", "off"); });
    let release, requested;
    const hold = new Promise((resolve) => { release = resolve; });
    const arrived = new Promise((resolve) => { requested = resolve; });
    let interceptedWrites = 0;
    await context.route("**/api/**", async (route) => {
      const path = new URL(route.request().url()).pathname, method = route.request().method();
      if (path === "/api/e/foundation-receipt") return route.fulfill({ json: { event: { ...demo, slug: "foundation-receipt", name: "Foundation receipt check", autoApprove: "off", memoryCap: null, frameIds: ["polaroid"], uploadsOpen: true } } });
      if (path.endsWith("/capacity")) return route.fulfill({ json: { open: true, memoryCap: null, photoCap: null, photosLeft: null, memoriesLeft: null } });
      if (path.endsWith("/memories") && method === "POST") {
        interceptedWrites++; requested(); await hold;
        return scenario === "queued" ? route.fulfill({ status: 503, json: { error: "unavailable" } }) : route.fulfill({ status: 201, json: { memory: { id: "foundation-fixture", status: scenario === "approved" ? "approved" : "pending", private: false } } });
      }
      if (path.endsWith("/memories")) return route.fulfill({ json: { memories: [], nextCursor: null } });
      throw new Error(`Unexpected fixture request ${method} ${path}`);
    });
    const page = await context.newPage(), errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${base}/${scenario === "demo" ? "demo" : "foundation-receipt"}/create`);
    await page.getByRole("button", { name: /Tulis ucapan/ }).click();
    await page.locator('input[autocomplete="name"]').fill("Foundation receipt review");
    await page.locator("textarea").first().fill("This is an isolated browser fixture, not a guest memory.");
    if (await page.locator('#consent-box').count()) await page.locator('#consent-box').check();
    await page.getByRole("button", { name: "Hantar ucapan", exact: true }).click();
    if (scenario !== "demo") {
      await arrived; await page.waitForTimeout(150);
      assert.equal(await page.locator(".ps").count(), 0, "No ceremony before a receipt");
      release();
    }
    if (scenario === "queued") {
      await page.waitForFunction(() => document.querySelector(".ty h1")?.textContent === "Menunggu pada peranti ini");
      assert.equal(await page.locator(".ps").count(), 0);
      assert.match(await page.locator(".ty-visibility").innerText(), /belum disahkan/);
    } else {
      await page.waitForFunction(() => document.querySelector(".ty-status")?.classList.contains("done"));
      if (scenario === "reduced") assert.equal(await page.locator(".ps").count(), 0);
      else { await page.locator(".ps").waitFor(); assert.equal(await page.locator(".ps-slot-label").textContent(), "Peti kenangan"); }
      const text = await page.locator(".ty-visibility").innerText();
      assert.match(text, scenario === "demo" ? /telefon lain tidak dapat melihatnya/ : scenario === "approved" ? /Semua tetamu boleh melihat/ : /Tetamu lain belum boleh melihat/);
    }
    assert.deepEqual(errors, []);
    receipts.push({ scenario, interceptedWrites, backendWrites: false, ceremonyBeforeReceipt: false, errors });
    await context.close();
  }
  await writeFile(`${out}/results.json`, JSON.stringify({ states: results.length, fixtureOnly: true, backendWrites: false, results, receipts }, null, 2));
  console.log(JSON.stringify({ states: results.length, receiptScenarios: receipts.length, scriptErrors: 0, horizontalOverflow: 0, output: out }));
} finally { await browser.close(); }
