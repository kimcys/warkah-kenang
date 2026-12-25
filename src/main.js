import "../vendor/warkah-ui/tokens.css";
import { privatePage } from "./lib/seo.js";
import { policyKind } from "./lib/policy-routes.js";
import "./style.css";
import "./styles/redesign.css";
import "./styles/guest-capture-layout.css";
import "./styles/guest-capture-stage.css";
import "./styles/audit-polish.css";
import "./styles/wish-note.css";
import "./styles/cassette-player.css";
import "./styles/clip-film.css";
import "./styles/qr-placement-showcase.css";
import "./styles/guest-prints-cta.css";
import "./styles/clean-site.css";
import "./styles/clean-owner.css";
import "./styles/clean-guest.css";
import "./styles/pwa.css";
import { loadEvent, applyTheme, resetTheme } from "./lib/events.js";
import { play } from "./lib/sound.js";
import { h } from "./lib/dom.js";
import { recoveryPanel } from "./lib/upload-recovery.js";
import { getStore } from "./lib/store.js";
import { isExpired } from "./lib/expiry.js";
import { landing } from "./screens/landing.js";
import { create } from "./screens/create.js";
import { wall } from "./screens/wall.js";
import { reducedMotion } from "./lib/motion.js";
import { join } from "./screens/join.js";
import { quiz } from "./screens/quiz.js";
import { t, setEventKind } from "./lib/i18n.js";
import { applyMotionPreference } from "./lib/motion.js";
import { statusPage } from "./screens/status.js";
import { marketingOn } from "./lib/site.js";
import { ownedEvent } from "./lib/dashboard-navigation.js";
import { syncPwa } from "./lib/pwa.js";
import { currentDemoVariant, demoPath, rememberDemoVariant } from "./lib/demo-context.js";

// Routes: /<slug>  /<slug>/create  /wall  /admin  /slideshow  /standee  /keepsake  /report  /quiz     /join (event code)     /app (the couple's account, new API only)     /studio (Warkah admin)     ("/" is the public home page, /panduan the guides and tools, and /harga the pricing page where the new API is on, /demo the demo; otherwise "/" opens the demo)
// Screens most guests never open are loaded only when asked for, so the pages guests do open start sooner.
const LATER = {
  admin: () => import("./screens/admin.js").then((m) => m.admin), slideshow: () => import("./screens/slideshow.js").then((m) => m.slideshow),
  standee: () => import("./screens/standee.js").then((m) => m.standee), keepsake: () => import("./screens/keepsake.js").then((m) => m.keepsake), report: () => import("./screens/report.js").then((m) => m.report)
};
const app = document.getElementById("app");
let current = { cleanup: null };
let renderToken = 0;
let leaveRequest = null;

// Between the guest's own pages (the event page, the camera, the wall, the quiz) the old page cross-fades into the new one (the View
// Transitions API where the browser has it; otherwise, and with reduced motion, an instant swap). The couple's and staff's pages stay instant.
const GUEST_SCREENS = new Set(["", "create", "wall", "quiz"]);
const guestPath = (p) => { const [slug = "", screen = ""] = new URL(p, location.origin).pathname.split("/").filter(Boolean); return slug && !["app", "w", "join", "studio", "papan", "harga", "privasi", "terma", "panduan"].includes(slug) && GUEST_SCREENS.has(screen) ? slug : null; };
export function go(path) {
  path = demoPath(path);
  // a new page starts at the top (the public pages render without scrolling, so a language switch keeps its place);
  // a #section link scrolls itself
  const target = new URL(path, location.href);
  const fresh = target.pathname !== location.pathname && !target.hash;
  const swap = () => { history.pushState({}, "", path); return Promise.resolve(render()).then((r) => { if (fresh) window.scrollTo(0, 0); return r; }); };
  const run = () => {
    const from = guestPath(location.pathname); const to = guestPath(path);
    if (typeof document.startViewTransition === "function" && !reducedMotion() && from && from === to) document.startViewTransition(swap);
    else swap();
  };
  if (!current.beforeLeave) return run();
  if (leaveRequest) return leaveRequest;
  const token = renderToken;
  leaveRequest = Promise.resolve(current.beforeLeave()).then(allowed => { if (allowed && token === renderToken) run(); }).finally(() => { leaveRequest = null; });
  return leaveRequest;
}
window.addEventListener("popstate", async () => {
  const guard = current.beforeLeave, previous = current.path, token = renderToken;
  // a page can answer the browser's Back itself (the create flow steps back one screen instead of leaving)
  if (!guard || await guard({ popstate: true })) { if (token === renderToken) render(); }
  else if (token === renderToken && previous) history.pushState({}, "", previous);
});
// a soft tick on every tap of a button or link (when sound is on; the speaker switch mutes it)
document.addEventListener("pointerdown", (e) => { const el = e.target.closest?.("button, a[href], [role=button], summary"); if (el && !el.disabled && el.getAttribute("aria-disabled") !== "true" && !el.closest(".sound-switch, .shutter")) play("tick"); }, true);

const OWNER_SCREENS = ["admin", "standee", "keepsake", "report"];
let ownerMemo = null; // { user, weddings, at }: the signed-in account and its events, as last confirmed by the API in this visit
// What this visit already knows about the signed-in account: what the owner pages confirmed, or what the /app pages loaded.
function knownOwner() {
  if (ownerMemo && Date.now() - ownerMemo.at < 300_000) return ownerMemo;
  const a = getStore().account;
  return a?.user && a.lastWeddings ? { user: a.user, weddings: a.lastWeddings, at: Date.now() } : null;
}
async function resolveOwner(slug) {
  try {
    const api = getStore().account;
    const user = await api.whenAuth(); if (!user) return null;
    const weddings = await api.listWeddings(); if (!ownedEvent(weddings, slug)) return null;
    return (ownerMemo = { user, weddings, at: Date.now() });
  } catch { return null; }
}

async function render() {
  const token = ++renderToken;
  const path = location.pathname;
  current.cleanup?.();
  current = { cleanup: null, path: `${location.pathname}${location.search}${location.hash}` };
  const [slug = "demo", screen = ""] = path.split("/").filter(Boolean);
  const demoVariant = slug === "demo" ? currentDemoVariant() : null;
  if (demoVariant) {
    const canonical = demoPath(`${location.pathname}${location.search}${location.hash}`, demoVariant);
    if (canonical !== `${location.pathname}${location.search}${location.hash}`) history.replaceState(history.state, "", canonical);
    rememberDemoVariant(demoVariant);
    current.path = canonical;
  }
  // Owner pages (dashboard, QR designer, album, report) keep the old page, with its menu, on screen until the next one is ready, so
  // moving between them does not flash a bare page. Only when this account's events were already confirmed in this visit.
  const ownerFlow = OWNER_SCREENS.includes(screen) && (slug === "demo" || Boolean(getStore().account));
  const known = knownOwner();
  const cached = ownerFlow && slug !== "demo" && known && ownedEvent(known.weddings, slug) ? known : null;
  const hold = Boolean(cached) && Boolean(app.querySelector(".wk-owner-shell"));
  // a public page swaps in for what is on screen (perhaps the build's saved copy of it) only once it is ready: no blank moment
  const isPublic = marketingOn && (path === "/" || slug === "harga" || slug === "panduan" || Boolean(policyKind(path)));
  if (!hold && !isPublic) app.replaceChildren();
  resetTheme(); // an event page applies its own colours again below
  setEventKind(null); // and its own wording (a birthday says "tuan rumah", not "pengantin"); every other page reads as written
  // The accepted demo redesign (v3) applies to these demo screens only; real events keep their own theme.
  if (slug === "demo" && ["admin", "keepsake", "report", "standee"].includes(screen)) document.body.dataset.v3 = "demo"; else delete document.body.dataset.v3;
  document.body.dataset.hall = ""; // guest screens that have been restyled turn this on, so they follow the phone's dark setting
  // The clean (Mobbin-style) look for the couple's and Warkah's own working pages: account, studio and the event's owner tools (src/styles/clean-owner.css).
  document.body.toggleAttribute("data-clean-owner", slug === "app" || slug === "studio" || OWNER_SCREENS.includes(screen));
  syncPwa(path, go); // hosts and staff can install the app; guest pages never offer it
  privatePage("Warkah Kenang");   // until a public page (home, pricing, a policy) says otherwise: guest walls, the account, the studio
  const policy=policyKind(path);
  // The clean look for guest pages (src/styles/clean-guest.css): plain chrome around the couple's moments (envelope, postmark, washing line).
  // Not on the event screen (TV), Warkah's own site pages or the owner tools.
  document.body.toggleAttribute("data-clean-guest", Boolean(slug) && !["app", "studio", "papan", "harga", "panduan"].includes(slug) && !policy && !OWNER_SCREENS.includes(screen) && screen !== "slideshow");
  document.body.classList.toggle("site", marketingOn && (path === "/" || slug === "harga" || slug === "panduan" || Boolean(policy)));
  if (marketingOn && path === "/") { const { home } = await import("./screens/home-v2.js"); if (token !== renderToken) return; const homePage = home({ go, rerender: render }); app.replaceChildren(homePage); current.cleanup = () => homePage.cleanup?.(); return; }
  if (marketingOn && policy) { const { policyPage } = await import("./screens/legal.js"); if (token !== renderToken) return; const page = policyPage({ go, rerender: render },policy); app.replaceChildren(page); current.cleanup = () => page.cleanup?.(); return; }
  if (marketingOn && slug === "harga") { const { pricing } = await import("./screens/marketing.js"); if (token !== renderToken) return; const page = pricing({ go, rerender: render }); app.replaceChildren(page); current.cleanup = () => page.cleanup?.(); return; }
  if (marketingOn && slug === "panduan") { const { guidesPage } = await import("./screens/guides.js"); if (token !== renderToken) return; const page = guidesPage({ go, rerender: render }, screen); if (page) { app.replaceChildren(page); current.cleanup = () => page.cleanup?.(); scrollTo(0, 0); return; } app.replaceChildren(statusPage({ kind: "notfound", slug: path, go, rerender: render })); return; }
  if (marketingOn && slug === "w" && screen) { document.body.dataset.hall = "auto"; const { hub } = await import("./screens/hub.js"); if (token !== renderToken) return; const page=hub({ go, slug: screen, rerender: render,mount:fn=>{const previous=current.cleanup;current.cleanup=()=>{previous?.();fn?.();};} });app.append(page); return; }
  if (slug === "papan" && import.meta.env.DEV && new URLSearchParams(location.search).has("foundation")) {
    const { foundation } = await import("./screens/foundation.js");
    if (token !== renderToken) return;
    document.title = "Warkah · Redesign foundation";
    const page = foundation({ rerender: render }); app.append(page); current.cleanup = page.cleanup; return;
  }
  if (slug === "papan" && import.meta.env.DEV && new URLSearchParams(location.search).has("memory-cards")) {
    const { memoryCardReview } = await import("./screens/memory-card-review.js");
    const page = await memoryCardReview(); if (token !== renderToken) { page.cleanup(); return; }
    app.append(page); current.cleanup = page.cleanup; return;
  }
  if (slug === "papan") {
    if (import.meta.env.DEV) { document.title = "v2 · Ikon, gerak dan bunyi"; const { board } = await import("./screens/board.js"); if (token !== renderToken) return; app.append(board()); }
    else app.append(statusPage({ kind: "notfound", slug, go, rerender: render }));
    return;
  } // Internal visual review stays available locally and is excluded from the production build.
  if (slug === "join") { document.body.dataset.hall = "auto"; app.append(join({ go, rerender: render,mount:fn=>{current.cleanup=fn;} })); return; }
  // the legacy Firebase Studio is only in the old Firebase Hosting build; the edge build has no Firebase (src/lib/store.js)
  if (slug === "studio" && import.meta.env.VITE_API) { app.append(statusPage({ kind: "notfound", slug, go, rerender: render })); return; }
  if (slug === "studio" && !import.meta.env.VITE_API) { const { studio } = await import("./screens/studio.js"); if (token !== renderToken) return; const page = studio({ go }); app.append(page); current.cleanup = () => page.cleanup?.(); return; }
  if (slug === "app") { const { account } = await import("./screens/account.js"); if (token !== renderToken) return; const page = account({ go, path: path.split("/").filter(Boolean).slice(1) }); app.append(page); current.cleanup = () => page.cleanup?.(); return; }
  if (!hold) app.append(h("main", { class: "page center loading", "aria-label": t("Memuatkan…") }, h("img", { class: "seal", src: "/brand/seal.webp", alt: "" })));
  const event = await loadEvent(slug, { fresh: screen === "admin" || new URLSearchParams(location.search).has("preview") }); // the couple's dashboard and its preview must see its own latest changes, not a page cached a few seconds ago
  if (token !== renderToken) return;   // the guest already moved on
  setEventKind(event?.kind);
  if (!hold || !event) app.replaceChildren();
  const recoveryOnly = screen === "create" && new URLSearchParams(location.search).has("recovery");
  if (!event) {
    document.body.dataset.hall = "auto";
    if (recoveryOnly) {
      const panel = recoveryPanel({ slug, supported: false, unavailable: t("Majlis ini tidak dijumpai. Semak pautan atau kod pada standee."), retry: async () => {} });
      app.append(h("main", { class: "page" }, h("header", { class: "bar" }, h("a", { href: `/${slug}`, onclick: (e) => { e.preventDefault(); go(`/${slug}`); } }, t("Kembali")), h("h1", {}, t("Kiriman pada peranti ini"))), panel)); current.cleanup = panel.dispose;
    } else app.append(statusPage({ kind: getStore().wasRemoved?.(slug) ? "removed" : "notfound", slug, go, rerender: render }));
    return;
  }
  applyTheme(event);
  // a closed wall is sealed for guests only: the couple's own pages (dashboard, TV, print, album, report) always open, so they can download what is left
  const COUPLE_SCREENS = ["admin", "slideshow", "standee", "keepsake", "report"];
  if (isExpired(event) && !COUPLE_SCREENS.includes(screen) && !recoveryOnly) {
    app.replaceChildren();
    document.body.dataset.hall = "auto";
    const page=statusPage({ kind:"sealed",event,go,rerender:render });app.append(page);current.cleanup=()=>page.cleanup?.();
    return;
  }
  document.body.dataset.hall = screen === "" || screen === "wall" ? "auto" : ""; // the screens that have been restyled follow the phone's dark setting
  const ctx = { event, slug, go, rerender: render, beforeLeave: (guard) => { if (token === renderToken) current.beforeLeave = guard; }, mount: (cleanup) => {
    if (token !== renderToken) { cleanup?.(); return; }
    const previous = current.cleanup; current.cleanup = () => { previous?.(); cleanup?.(); };
  } };
  const screens = { "": landing, create, wall, quiz };
  // settings (thank-you note, auto-approve mode) come from Firestore when the real store is on; do not wait long for them
  await Promise.race([Promise.resolve(getStore().preload?.(slug)), new Promise((r) => setTimeout(r, 1500))]);
  if (token !== renderToken) return;
  // an address under the event that is not one of its screens is "not found" (the Worker answers it with a 404 too)
  if (!screens[screen] && !LATER[screen]) { app.replaceChildren(statusPage({ kind: "notfound", slug: path, go, rerender: render })); return; }
  const screenFn = screens[screen] || await LATER[screen]();
  if (token !== renderToken) return;
  const screenNode = screenFn(ctx);
  if (!ownerFlow) app.replaceChildren(screenNode);
  if (demoVariant) {
    // Keep real hrefs correct for new tabs, refresh and storage-denied browsers too.
    const links = () => app.querySelectorAll("a[href]").forEach(a => {
      const href = a.getAttribute("href"), next = demoPath(href, demoVariant);
      if (next !== href) a.setAttribute("href", next);
    });
    links();
    const observer = new MutationObserver(links);
    observer.observe(app, { childList: true, subtree: true });
    const previous = current.cleanup;
    current.cleanup = () => { observer.disconnect(); previous?.(); };
  }
  // The management menu goes around the screen only when the API confirms this account owns the event; the screen keeps its own auth.
  // The menu and the screen are put on the page in one step, so there is no moment with the bare screen.
  if (ownerFlow) {
    let info = slug === "demo" ? { user: null, weddings: [] } : cached;
    if (!info) info = await resolveOwner(slug);
    if (token !== renderToken) return;
    if (!info) { app.replaceChildren(screenNode); window.scrollTo(0, 0); return; }
    const api = getStore().account;
    const { ownerShell } = await import("./lib/owner-shell.js"); if (token !== renderToken) return;
    const content = h("div", { class: "wk-owner-legacy" }, screenNode);
    const tab = new URLSearchParams(location.search).get("tab") || "ringkasan";
    let shell;
    const wrap = () => {
      shell = ownerShell({ api, content, getBilling: api?.getBilling?.bind(api), weddings: info.weddings, slug, section: screen === "admin" ? new URLSearchParams(location.search).get("tab") || tab : screen, returnTab: tab, user: info.user, go,
        created: screen === "admin" && new URLSearchParams(location.search).has("created"), demoEvent: slug === "demo" ? event : null,
        onLanguageChange: () => {
          const page = content.querySelector(".wk-dashboard");
          if (page?.refreshLanguage) { page.refreshLanguage(); shell.cleanup(); wrap(); }
          else go(`${location.pathname}${location.search}${location.hash}`);
        },
        onSignOut: async () => { ownerMemo = null; await api.signOut(); go("/app"); } });
      app.replaceChildren(shell.el);
      const sync = () => { if (token === renderToken) current.path = `${location.pathname}${location.search}${location.hash}`; const page = content.querySelector(".wk-dashboard"); if (page) shell.updateDashboard({ tab: page.dataset.tab, pending: page.dataset.pending || "…", ready: page.dataset.ready }); };
      shell.el.addEventListener("wk-dashboard-state", sync); sync();
    };
    wrap(); ctx.mount(() => shell.cleanup());
    // A menu drawn from the remembered list is checked again in the background and brought up to date.
    if (cached) resolveOwner(slug).then((fresh) => { if (fresh && token === renderToken) shell.refresh?.(fresh.weddings); });
  }
  window.scrollTo(0, 0);
}

applyMotionPreference(); // the "Kurangkan gerakan" setting, before anything moves
render();
