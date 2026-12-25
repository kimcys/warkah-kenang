// Saves the public pages as finished HTML, so search engines and link previews read the full page without running the app. The same
// file in Warkah Kad and Warkah Kenang (scripts/prerender.mjs: change them together). Runs after `vite build`:
//
//   node scripts/prerender.mjs / /terma /privasi           each path is opened in headless Chromium and saved to dist/_pre/
//
// "/" is saved as dist/_pre/home.html, "/terma/bayaran-balik" as dist/_pre/terma/bayaran-balik.html. The Worker answers those paths
// with the saved page; the app then starts as usual and draws the same page over it. The pages are taken in Bahasa Melayu, signed
// out, with reduced motion (so nothing is caught half-way through an animation), and with no API: a page that needs the server for
// its first draw does not belong here. Needs Chromium for Playwright: `npx playwright install chromium` (CI: `--with-deps`).
// SKIP_PRERENDER=1 skips it, for a quick local build.

import { createServer } from "node:http";
import { readFile, mkdir, writeFile, stat } from "node:fs/promises";
import { extname, join, dirname, resolve } from "node:path";

const DIST = resolve(process.argv.find((a) => a.startsWith("--dist="))?.slice(7) || "dist");
const ROUTES = process.argv.slice(2).filter((a) => a.startsWith("/"));
const DEFER_APP = new Set(["/"]);   // pages whose app waits for the page to load (deferApp below)
if (process.env.SKIP_PRERENDER === "1") { console.log("prerender: skipped (SKIP_PRERENDER=1)"); process.exit(0); }
if (!ROUTES.length) { console.error("prerender: name the paths to save, e.g. node scripts/prerender.mjs / /terma"); process.exit(1); }

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif",
  ".woff2": "font/woff2", ".woff": "font/woff", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg", ".txt": "text/plain", ".xml": "application/xml" };
const shell = await readFile(join(DIST, "index.html"), "utf8");

// dist as the Worker would serve it, minus the Worker: the API is "not signed in / not here" for everything
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path.startsWith("/api/")) { res.writeHead(path.startsWith("/api/auth") ? 401 : 404, { "content-type": "application/json" }); return res.end("{}"); }
  const file = join(DIST, path);
  try {
    if (file.startsWith(DIST) && (await stat(file)).isFile()) { res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }); return res.end(await readFile(file)); }
  } catch { /* not a file: the app */ }
  if (extname(path)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[".html"] }); res.end(shell);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const origin = `http://127.0.0.1:${server.address().port}`;

let chromium;
try { ({ chromium } = await import("playwright")); } catch { fail("the playwright package is missing: npm install"); }
let browser;
try { browser = await chromium.launch(); } catch (e) { fail(`Chromium for Playwright is not installed: npx playwright install chromium\n${e.message.split("\n")[0]}`); }
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "ms-MY", reducedMotion: "reduce", serviceWorkers: "block" });

let failed = 0;
for (const route of ROUTES) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(origin + route, { waitUntil: "networkidle", timeout: 45000 });
    await page.waitForFunction(() => document.querySelector('link[rel="canonical"]') && document.querySelector("#app h1, #app h2"), null, { timeout: 15000 });
    await page.waitForTimeout(400);   // a last frame for late text (counters, a font swap)
    const html = await page.evaluate((defer) => {
      // only what the shell has, plus the page: anything the app put straight on <body> (a dialog, a toast) is drawn again when it starts
      for (const el of [...document.body.children]) if (!el.matches("#app, #toast, .skip, script")) el.remove();
      document.documentElement.classList.remove("scrolled", "menu-lock");
      // a stylesheet that loads without blocking the first paint (media="print" until onload) goes back to waiting
      for (const link of document.querySelectorAll("link[data-async-css]")) link.media = "print";
      if (defer) {
        // pictures well below the first screen wait until the page has loaded or the visitor first scrolls or taps (deferApp below
        // puts them back): left to the browser, even lazy ones up to 2500 px down (the sample wall's photos among them) were fetched before the hero was drawn. The app
        // draws them as before once it runs.
        const below = (el) => el.getBoundingClientRect().top + scrollY > 1000;   // the page is saved 1280 x 900: the sample wall starts below that
        for (const img of document.querySelectorAll("#app img")) if (below(img)) {
          for (const a of ["srcset", "src"]) if (img.hasAttribute(a)) { img.setAttribute(`data-later-${a}`, img.getAttribute(a)); img.removeAttribute(a); }
        }
        for (const el of document.querySelectorAll('#app [style*="url("]')) if (below(el)) {
          el.dataset.laterStyle = el.getAttribute("style");
          el.setAttribute("style", el.getAttribute("style").replace(/url\([^)]*\)/g, "none"));
        }
      }
      return "<!doctype html>\n" + document.documentElement.outerHTML;
    }, DEFER_APP.has(route)).then(async (saved) => (DEFER_APP.has(route) ? deferApp(await inlineCss(page, saved)) : saved));
    const words = (await page.locator("#app").innerText()).split(/\s+/).filter(Boolean).length;
    const title = await page.title();
    if (words < 60) throw new Error(`only ${words} words on the page`);
    if (errors.length) console.warn(`prerender: ${route}: page errors (kept the page): ${errors.slice(0, 3).join(" | ")}`);
    const out = join(DIST, "_pre", (route === "/" ? "home" : route.replace(/^\/|\/$/g, "")) + ".html");
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, html);
    console.log(`prerender: ${route} -> ${out.slice(DIST.length + 1)} (${words} words, "${title}")`);
  } catch (e) {
    failed++;
    console.error(`prerender: ${route} FAILED: ${e.message.split("\n")[0]}`);
  } finally { await page.close(); }
}
await browser.close();
server.close();
if (failed) fail(`${failed} page(s) not saved`);

// The saved home page is complete without the app, so there the app (about 230 KB compressed) starts only once the page has loaded,
// or at the visitor's first tap, key or scroll if that comes sooner. Fetched at the start, it shared a phone's bandwidth with the
// stylesheet and the hero's pictures and ran before they were drawn, which put the page's Largest Contentful Paint behind it. The
// links work without it (real hrefs); the app then draws the same page over this one, the hero already settled (src/screens/home-v2.js).
function deferApp(html) {
  const entry = html.match(/<script type="module" crossorigin="" src="(\/assets\/[^"]+\.js)"><\/script>/);
  if (!entry) throw new Error("the app's script tag was not found in the saved page");
  const start = `<script>(function(){var on=["pointerdown","keydown","touchstart","scroll"],done=0;function go(){if(done)return;done=1;`
    + `document.querySelectorAll("[data-later-style]").forEach(function(e){e.setAttribute("style",e.dataset.laterStyle);e.removeAttribute("data-later-style")});`
    + `document.querySelectorAll("img[data-later-src],img[data-later-srcset]").forEach(function(e){["srcset","src"].forEach(function(a){var v=e.getAttribute("data-later-"+a);if(v!==null){e.setAttribute(a,v);e.removeAttribute("data-later-"+a)}})});`
    + `on.forEach(function(t){removeEventListener(t,go,true)});var wait=[].slice.call(document.querySelectorAll("link[data-rest-css]"));`
    + `function next(){if(--n>0)return;var s=document.createElement("script");s.type="module";s.crossOrigin="";s.src=${JSON.stringify(entry[1])};document.head.appendChild(s)}`
    + `var n=wait.length+1;wait.forEach(function(l){l.addEventListener("load",next);l.addEventListener("error",next);l.href=l.getAttribute("data-rest-css")});next()}on.forEach(function(t){addEventListener(t,go,{capture:true,passive:true})});`
    + `if(document.readyState==="complete")go();else addEventListener("load",function(){setTimeout(go,0)})})()</script>`;
  // the modules the home page imports are fetched by the app itself when it starts, not here at high priority
  return html.replace(entry[0], start).replace(/<link rel="modulepreload"[^>]*>\n?/g, "");
}

// The rules the saved page uses go inline, so the first paint does not wait for the whole stylesheet (about 140 KB compressed, most
// of it for the guest, owner and staff screens). The stylesheets themselves are fetched when the app starts (deferApp: on load or the
// first scroll, tap or key), and the app waits for them. Each stylesheet follows its own inline subset, in the
// same order, so once both are in the cascade is exactly the stylesheet's. A rule is kept when one of its selectors, less states
// such as :hover and parts such as ::before, matches the saved page; @media and @supports blocks keep the rules inside that do (they
// decide by width, not by the window this page was saved in); a selector the browser cannot test is kept.
async function inlineCss(page, html) {
  const { default: postcss } = await import("postcss");
  const tags = [...html.matchAll(/<link rel="stylesheet" crossorigin="" href="(\/assets\/[^"]+\.css)">/g)];
  if (!tags.length) throw new Error("inlineCss: no stylesheet found in the saved page");
  const sheets = await Promise.all(tags.map(async ([tag, href]) => ({ tag, href, root: postcss.parse(await readFile(join(DIST, href), "utf8")) })));
  const rulesOf = (root) => { const out = []; root.walkRules((r) => { if (r.parent.type === "rule" || (r.parent.type === "atrule" && /keyframes$/i.test(r.parent.name))) return; out.push(r); }); return out; };
  const selectors = [...new Set(sheets.flatMap((s) => rulesOf(s.root).flatMap((r) => r.selectors)))];
  const used = new Set(await page.evaluate((list) => {
    const LOOSE = /::?(?:-[\w-]+|after|before|first-line|first-letter|placeholder|selection|marker|backdrop|file-selector-button|hover|focus-visible|focus-within|focus|active|visited|target|link|autofill)(?![\w-])/g;
    return list.filter((sel) => {
      const base = sel.replace(LOOSE, "").trim();
      if (!base || /[>+~]$/.test(base)) return true;
      try { return Boolean(document.querySelector(base)); } catch { return true; }
    });
  }, selectors));
  let out = html;
  for (const { tag, href, root } of sheets) {
    for (const r of rulesOf(root)) if (!r.selectors.some((sel) => used.has(sel))) r.remove();
    for (let again = true; again;) { again = false; root.walkAtRules((a) => { if (a.nodes && !a.nodes.length) { a.remove(); again = true; } }); }
    let css = root.toString();
    root.walkAtRules(/keyframes$/i, (a) => { if (!css.replace(a.toString(), "").includes(a.params)) a.remove(); });   // unused animations
    css = root.toString().replace(/<\/style/gi, "<\\/style");
    const rest = `<link rel="stylesheet" crossorigin="" data-rest-css="${href}">`;
    out = out.replace(tag, () => `<style data-critical="${href}">${css}</style>${rest}<noscript><link rel="stylesheet" crossorigin="" href="${href}"></noscript>`);
  }
  return out;
}

function fail(message) { console.error(`prerender: ${message}`); server.close(); process.exit(1); }
