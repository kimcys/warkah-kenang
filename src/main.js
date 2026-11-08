import "./style.css";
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
import { t } from "./lib/i18n.js";
import { applyMotionPreference } from "./lib/motion.js";
import { statusPage } from "./screens/status.js";
import { marketingOn } from "./lib/site.js";

// Routes: /<slug>  /<slug>/create  /wall  /admin  /slideshow  /standee  /keepsake  /report  /quiz     /join (event code)     /app (the couple's account, new API only)     /studio (Warkah admin)     ("/" is the public home page and /harga the pricing page where the new API is on, /demo the demo; otherwise "/" opens the demo)
// Screens most guests never open are loaded only when asked for, so the pages guests do open start sooner.
const LATER = {
  admin: () => import("./screens/admin.js").then((m) => m.admin), slideshow: () => import("./screens/slideshow.js").then((m) => m.slideshow),
  standee: () => import("./screens/standee.js").then((m) => m.standee), keepsake: () => import("./screens/keepsake.js").then((m) => m.keepsake), report: () => import("./screens/report.js").then((m) => m.report)
};
const app = document.getElementById("app");
let current = { cleanup: null };
let renderToken = 0;

// Between the guest's own pages (the event page, the camera, the wall, the quiz) the old page cross-fades into the new one (the View
// Transitions API where the browser has it; otherwise, and with reduced motion, an instant swap). The couple's and staff's pages stay instant.
const GUEST_SCREENS = new Set(["", "create", "wall", "quiz"]);
const guestPath = (p) => { const [slug = "", screen = ""] = new URL(p, location.origin).pathname.split("/").filter(Boolean); return slug && !["app", "w", "join", "studio", "papan", "harga", "privasi", "terma"].includes(slug) && GUEST_SCREENS.has(screen) ? slug : null; };
export function go(path) {
  const swap = () => { history.pushState({}, "", path); return render(); };
  const from = guestPath(location.pathname); const to = guestPath(path);
  if (typeof document.startViewTransition === "function" && !reducedMotion() && from && from === to) document.startViewTransition(swap);
  else swap();
}
window.addEventListener("popstate", render);
// a soft tick on every tap of a button or link (when sound is on; the speaker switch mutes it)
document.addEventListener("pointerdown", (e) => { const el = e.target.closest?.("button, a[href], [role=button], summary"); if (el && !el.disabled && el.getAttribute("aria-disabled") !== "true" && !el.closest(".sound-switch, .shutter")) play("tick"); }, true);

async function render() {
  const token = ++renderToken;
  const path = location.pathname;
  current.cleanup?.();
  current = { cleanup: null };
  const [slug = "demo", screen = ""] = path.split("/").filter(Boolean);
  app.replaceChildren();
  resetTheme(); // an event page applies its own colours again below
  document.body.dataset.hall = ""; // guest screens that have been restyled turn this on, so they follow the phone's dark setting
  document.title = "Warkah Kenang";
  document.body.classList.toggle("site", marketingOn && (path === "/" || ["harga", "privasi", "terma"].includes(slug)));
  if (marketingOn && path === "/") { const { home } = await import("./screens/home-v2.js"); if (token !== renderToken) return; const homePage = home({ go, rerender: render }); app.append(homePage); current.cleanup = () => homePage.cleanup?.(); return; }
  if (marketingOn && (slug === "privasi" || slug === "terma")) { const { privacyPage, termsPage } = await import("./screens/legal.js"); if (token !== renderToken) return; app.append((slug === "privasi" ? privacyPage : termsPage)({ go, rerender: render })); return; }
  if (marketingOn && slug === "harga") { const { pricing } = await import("./screens/marketing.js"); if (token !== renderToken) return; app.append(pricing({ go, rerender: render })); return; }
  if (marketingOn && slug === "w" && screen) { document.body.dataset.hall = "auto"; const { hub } = await import("./screens/hub.js"); if (token !== renderToken) return; app.append(hub({ go, slug: screen, rerender: render })); return; }
  if (slug === "papan") { document.title = "v2 · Ikon, gerak dan bunyi"; const { board } = await import("./screens/board.js"); if (token !== renderToken) return; app.append(board()); return; } // the v2 review board: internal, not linked
  if (slug === "join") { document.body.dataset.hall = "auto"; app.append(join({ go, rerender: render })); return; }
  if (slug === "studio") { const { studio } = await import("./screens/studio.js"); if (token !== renderToken) return; app.append(studio({ go })); return; }
  if (slug === "app") { const { account } = await import("./screens/account.js"); if (token !== renderToken) return; app.append(account({ go, path: path.split("/").filter(Boolean).slice(1) })); return; }
  app.append(h("main", { class: "page center loading", "aria-label": t("Memuatkan…") }, h("img", { class: "seal", src: "/brand/seal.webp", alt: "" })));
  const event = await loadEvent(slug, { fresh: screen === "admin" || new URLSearchParams(location.search).has("preview") }); // the couple's dashboard and its preview must see its own latest changes, not a page cached a few seconds ago
  if (token !== renderToken) return;   // the guest already moved on
  app.replaceChildren();
  const recoveryOnly = screen === "create" && new URLSearchParams(location.search).has("recovery");
  if (!event) {
    document.body.dataset.hall = "auto";
    if (recoveryOnly) {
      const panel = recoveryPanel({ slug, supported: false, unavailable: t("Majlis ini tidak dijumpai. Semak pautan atau kod pada standee."), retry: async () => {} });
      app.append(h("main", { class: "page" }, h("header", { class: "bar" }, h("a", { href: `/${slug}`, onclick: (e) => { e.preventDefault(); go(`/${slug}`); } }, t("Kembali")), h("h1", {}, t("Kiriman pada peranti ini"))), panel)); current.cleanup = panel.dispose;
    } else app.append(statusPage({ kind: "notfound", slug, go, rerender: render }));
    return;
  }
  applyTheme(event);
  // a closed wall is sealed for guests only: the couple's own pages (dashboard, TV, print, album, report) always open, so they can download what is left
  const COUPLE_SCREENS = ["admin", "slideshow", "standee", "keepsake", "report"];
  if (isExpired(event) && !COUPLE_SCREENS.includes(screen) && !recoveryOnly) {
    document.body.dataset.hall = "auto";
    app.append(statusPage({ kind: "sealed", event, go, rerender: render }));
    return;
  }
  document.body.dataset.hall = screen === "" || screen === "wall" ? "auto" : ""; // the screens that have been restyled follow the phone's dark setting
  const ctx = { event, slug, go, rerender: render, mount: (cleanup) => (current.cleanup = cleanup) };
  const screens = { "": landing, create, wall, quiz };
  // settings (thank-you note, auto-approve mode) come from Firestore when the real store is on; do not wait long for them
  await Promise.race([Promise.resolve(getStore().preload?.(slug)), new Promise((r) => setTimeout(r, 1500))]);
  if (token !== renderToken) return;
  const screenFn = screens[screen] || (LATER[screen] ? await LATER[screen]() : landing);
  if (token !== renderToken) return;
  app.replaceChildren(screenFn(ctx));
  window.scrollTo(0, 0);
}

applyMotionPreference(); // the "Kurangkan gerakan" setting, before anything moves
render();
