import "./style.css";
import { getEvent, applyTheme } from "./lib/events.js";
import { h } from "./lib/dom.js";
import { getStore } from "./lib/store.js";
import { isExpired } from "./lib/expiry.js";
import { landing } from "./screens/landing.js";
import { create } from "./screens/create.js";
import { wall } from "./screens/wall.js";
import { admin } from "./screens/admin.js";
import { slideshow } from "./screens/slideshow.js";
import { standee } from "./screens/standee.js";
import { keepsake } from "./screens/keepsake.js";
import { join } from "./screens/join.js";

// Routes: /<slug>  /<slug>/create  /wall  /admin  /slideshow  /standee  /keepsake     /join (event code)     ("/" opens the demo)
const app = document.getElementById("app");
let current = { cleanup: null };

export function go(path) {
  history.pushState({}, "", path);
  render();
}
window.addEventListener("popstate", render);

function render() {
  const path = location.pathname;
  current.cleanup?.();
  current = { cleanup: null };
  const [slug = "demo", screen = ""] = location.pathname.split("/").filter(Boolean);
  app.replaceChildren();
  if (slug === "join") { app.append(join({ go })); return; }
  const event = getEvent(slug);
  if (!event) {
    app.append(h("main", { class: "page center" }, h("h1", { class: "serif" }, "Kenangan tidak dijumpai"), h("p", {}, "Sila imbas semula kod QR di majlis.")));
    return;
  }
  applyTheme(event);
  if (isExpired(event)) {
    app.append(h("main", { class: "page center" },
      h("h1", { class: "serif" }, "Kenangan telah tamat"),
      h("p", { class: "muted" }, `Dinding kenangan ${event.couple.first} & ${event.couple.second} sudah ditutup dan datanya telah dipadam. Terima kasih kerana meraikan bersama kami.`)));
    return;
  }
  const ctx = { event, slug, go, mount: (cleanup) => (current.cleanup = cleanup) };
  const screens = { "": landing, create, wall, admin, slideshow, standee, keepsake };
  const draw = () => { app.replaceChildren((screens[screen] || landing)(ctx)); window.scrollTo(0, 0); };
  // settings (thank-you note, auto-approve) come from Firestore when the real store is on; do not wait long for them
  const ready = Promise.race([Promise.resolve(getStore().preload?.(slug)), new Promise((r) => setTimeout(r, 1500))]);
  ready.then(() => { if (location.pathname === path) draw(); });
}

render();
