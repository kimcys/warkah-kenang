import "./style.css";
import { loadEvent, applyTheme } from "./lib/events.js";
import { h } from "./lib/dom.js";
import { getStore } from "./lib/store.js";
import { isExpired } from "./lib/expiry.js";
import { landing } from "./screens/landing.js";
import { create } from "./screens/create.js";
import { wall } from "./screens/wall.js";
import { admin } from "./screens/admin.js";
import { board } from "./screens/board.js";
import { reducedMotion } from "./lib/motion.js";
import { slideshow } from "./screens/slideshow.js";
import { standee } from "./screens/standee.js";
import { keepsake } from "./screens/keepsake.js";
import { join } from "./screens/join.js";
import { studio } from "./screens/studio.js";
import { account } from "./screens/account.js";
import { report } from "./screens/report.js";
import { quiz } from "./screens/quiz.js";
import { t } from "./lib/i18n.js";
import { applyMotionPreference } from "./lib/motion.js";
import { statusPage } from "./screens/status.js";
import { pricing } from "./screens/marketing.js";
import { home } from "./screens/home-v2.js";
import { privacyPage, termsPage } from "./screens/legal.js";
import { hub } from "./screens/hub.js";
import { marketingOn } from "./lib/site.js";

// Routes: /<slug>  /<slug>/create  /wall  /admin  /slideshow  /standee  /keepsake  /report  /quiz     /join (event code)     /app (the couple's account, new API only)     /studio (Warkah admin)     ("/" is the public home page and /harga the pricing page where the new API is on, /demo the demo; otherwise "/" opens the demo)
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

async function render() {
  const token = ++renderToken;
  const path = location.pathname;
  current.cleanup?.();
  current = { cleanup: null };
  const [slug = "demo", screen = ""] = path.split("/").filter(Boolean);
  app.replaceChildren();
  document.body.dataset.hall = ""; // guest screens that have been restyled turn this on, so they follow the phone's dark setting
  document.title = "Warkah Kenang";
  document.body.classList.toggle("site", marketingOn && (path === "/" || ["harga", "privasi", "terma"].includes(slug)));
  if (marketingOn && path === "/") { const homePage = home({ go, rerender: render }); app.append(homePage); current.cleanup = () => homePage.cleanup?.(); return; }
  if (marketingOn && slug === "privasi") { app.append(privacyPage({ go, rerender: render })); return; }
  if (marketingOn && slug === "terma") { app.append(termsPage({ go, rerender: render })); return; }
  if (marketingOn && slug === "harga") { app.append(pricing({ go, rerender: render })); return; }
  if (marketingOn && slug === "w" && screen) { document.body.dataset.hall = "auto"; app.append(hub({ go, slug: screen, rerender: render })); return; }
  if (slug === "papan") { document.title = "v2 · Ikon, gerak dan bunyi"; app.append(board()); return; } // the v2 review board: internal, not linked
  if (slug === "join") { document.body.dataset.hall = "auto"; app.append(join({ go, rerender: render })); return; }
  if (slug === "studio") { app.append(studio({ go })); return; }
  if (slug === "app") { app.append(account({ go, path: path.split("/").filter(Boolean).slice(1) })); return; }
  app.append(h("main", { class: "page center loading", "aria-label": t("Memuatkan…") }, h("img", { class: "seal", src: "/brand/seal.png", alt: "" })));
  const event = await loadEvent(slug, { fresh: screen === "admin" || new URLSearchParams(location.search).has("preview") }); // the couple's dashboard and its preview must see its own latest changes, not a page cached a few seconds ago
  if (token !== renderToken) return;   // the guest already moved on
  app.replaceChildren();
  if (!event) {
    document.body.dataset.hall = "auto";
    app.append(statusPage({ kind: "notfound", go, rerender: render }));
    return;
  }
  applyTheme(event);
  if (isExpired(event)) {
    document.body.dataset.hall = "auto";
    app.append(statusPage({ kind: "sealed", event, go, rerender: render }));
    return;
  }
  document.body.dataset.hall = screen === "" || screen === "wall" ? "auto" : ""; // the screens that have been restyled follow the phone's dark setting
  const ctx = { event, slug, go, rerender: render, mount: (cleanup) => (current.cleanup = cleanup) };
  const screens = { "": landing, create, wall, admin, slideshow, standee, keepsake, report, quiz };
  // settings (thank-you note, auto-approve mode) come from Firestore when the real store is on; do not wait long for them
  await Promise.race([Promise.resolve(getStore().preload?.(slug)), new Promise((r) => setTimeout(r, 1500))]);
  if (token !== renderToken) return;
  app.replaceChildren((screens[screen] || landing)(ctx));
  window.scrollTo(0, 0);
}

applyMotionPreference(); // the "Kurangkan gerakan" setting, before anything moves
render();
