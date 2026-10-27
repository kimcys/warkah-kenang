// Shared helpers for the UI audit capture: browser, contexts, the screenshot manifest.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { readdirSync } from "node:fs";

const require = createRequire(process.env.PW_DIR + "/");
export const { chromium } = require("playwright-core");

export const BASE = process.env.BASE || "http://localhost:8794";
export const OUT = process.env.OUT; // docs/ui-audit
export const STATE = JSON.parse(readFileSync(process.env.STATE, "utf8"));
export const LOG = process.env.DEV_LOG;
export const MOBILE = { width: 390, height: 844 };
export const DESKTOP = { width: 1360, height: 900 };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function chromePath() {
  const root = join(homedir(), "Library/Caches/ms-playwright");
  const dirs = readdirSync(root).filter((d) => d.startsWith("chromium-")).sort().reverse();
  for (const d of dirs) { const apps = join(root, d, "chrome-mac-arm64"); if (existsSync(apps)) { const app = readdirSync(apps).find((f) => f.endsWith(".app")); if (app) return join(apps, app, "Contents/MacOS", app.replace(/\.app$/, "")); } }
  throw new Error("no Chromium found");
}
export const launch = () => chromium.launch({ executablePath: chromePath(), args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });

const cookieOf = (raw) => { const [name, value] = raw.split(/=(.*)/s); return { name, value, domain: "localhost", path: "/", secure: true }; };
/** A browser context: `who` is "guest", "couple" or "staff"; `device` is "mobile" or "desktop"; `lang` is "ms" or "en"; `large` turns on large text. */
export async function context(browser, { who = "guest", device = "mobile", lang = "ms", large = false, scale = 1 } = {}) {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: device === "mobile" ? MOBILE : DESKTOP, deviceScaleFactor: scale, permissions: ["camera", "microphone"], hasTouch: device === "mobile", isMobile: false, locale: lang === "en" ? "en-MY" : "ms-MY" });
  if (who === "couple") await ctx.addCookies([cookieOf(STATE.coupleCookie)]);
  if (who === "staff") await ctx.addCookies([cookieOf(STATE.adminCookie)]);
  await ctx.addInitScript(([l, big]) => { try { localStorage.setItem("kenang-lang", l); if (big) localStorage.setItem("kenang-text", "large"); } catch {} }, [lang, large]);
  return ctx;
}

// ----- the manifest: one entry per screenshot, written as manifest.json and turned into the guide pages by build-docs.mjs
export const manifest = [];
const seen = new Set();
/**
 * Takes a screenshot and records it. meta: { area, id, title, route, who, desc, states?, notes? }.
 * opts: { full } whole scrolling page; { el } a selector or Locator to capture only that element.
 */
export async function snap(page, meta, opts = {}) {
  const device = meta.device || (page.viewportSize().width <= 480 ? "mobile" : "desktop");
  const file = `screens/${meta.area}/${meta.id}--${device}.jpg`;
  const abs = join(OUT, file);
  mkdirSync(dirname(abs), { recursive: true });
  await page.waitForTimeout(opts.settle ?? 500);
  if (opts.el) await page.addStyleTag({ content: ".atabs, .adminhead, .site-head { position: static !important; }" }).catch(() => {}); // sticky bars would cover an element crop
  const target = opts.el ? (typeof opts.el === "string" ? page.locator(opts.el).first() : opts.el) : null;
  if (target) await target.screenshot({ path: abs, animations: "disabled", type: "jpeg", quality: 88 });
  else await page.screenshot({ path: abs, fullPage: Boolean(opts.full), animations: "disabled", type: "jpeg", quality: 88 });
  // a page wider than the screen means sideways scrolling on a phone: record it so the audit can list every case
  const over = opts.el ? 0 : await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth).catch(() => 0);
  if (over > 2) console.log(`  !! OVERFLOW ${over}px sideways on ${file}`);
  const key = `${meta.area}/${meta.id}/${device}`;
  if (!seen.has(key)) { seen.add(key); manifest.push({ ...meta, device, file, ...(over > 2 ? { overflow: over } : {}) }); }
  console.log("  shot", file);
}
/** Writes manifest.json, keeping the entries of areas this run did not touch (so one area can be re-captured alone). */
export function saveManifest() {
  const file = join(OUT, "manifest.json");
  const touched = new Set(manifest.map((m) => m.area));
  let old = [];
  try { old = JSON.parse(readFileSync(file, "utf8")).filter((m) => !touched.has(m.area)); } catch { /* first run */ }
  writeFileSync(file, JSON.stringify([...old, ...manifest], null, 1));
}

/** Runs one section; a failure in one screenshot never stops the rest. */
export async function section(name, fn) {
  console.log(`== ${name}`);
  try { await fn(); } catch (e) { console.log(`  !! ${name} failed: ${String(e.message).split("\n")[0]}`); }
}
export const step = async (label, fn) => { try { await fn(); } catch (e) { console.log(`  !! ${label}: ${String(e.message).split("\n")[0]}`); } };

/** The sign-in code the fake mailer printed for `email`. */
export async function codeFor(email) {
  for (let i = 0; i < 25; i++) {
    await sleep(300);
    const hits = [...readFileSync(LOG, "utf8").matchAll(new RegExp(`to=${email.replace(/[.+]/g, "\\$&")}[\\s\\S]*?(\\d{6})`, "g"))];
    if (hits.length) return hits.at(-1)[1];
  }
  throw new Error("no code for " + email);
}
export const api = async (cookie, method, path, body) => {
  const res = await fetch(`${BASE}${path}`, { method, headers: { Cookie: cookie, Origin: BASE, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return res.ok ? res.json().catch(() => ({})) : Promise.reject(new Error(`${method} ${path} ${res.status}`));
};
