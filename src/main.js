import "./style.css";
import { loadEvent, applyTheme } from "./lib/events.js";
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
import { studio } from "./screens/studio.js";
import { report } from "./screens/report.js";
import { quiz } from "./screens/quiz.js";
import { t } from "./lib/i18n.js";

// Routes: /<slug>  /<slug>/create  /wall  /admin  /slideshow  /standee  /keepsake  /report  /quiz     /join (event code)     /studio (Warkah admin)     ("/" opens the demo)
const app = document.getElementById("app");
let current = { cleanup: null };
let renderToken = 0;

export function go(path) {
  history.pushState({}, "", path);
  render();
}
window.addEventListener("popstate", render);

async function render() {
  const token = ++renderToken;
  const path = location.pathname;
  current.cleanup?.();
  current = { cleanup: null };
  const [slug = "demo", screen = ""] = path.split("/").filter(Boolean);
  app.replaceChildren();
  if (slug === "join") { app.append(join({ go, rerender: render })); return; }
  if (slug === "studio") { app.append(studio({ go })); return; }
  app.append(h("main", { class: "page center" }, h("p", { class: "muted" }, t("Memuatkan…"))));
  const event = await loadEvent(slug);
  if (token !== renderToken) return;   // the guest already moved on
  app.replaceChildren();
  if (!event) {
    app.append(h("main", { class: "page center" }, h("h1", { class: "serif" }, t("Kenangan tidak dijumpai")), h("p", {}, t("Sila imbas semula kod QR di majlis."))));
    return;
  }
  applyTheme(event);
  if (isExpired(event)) {
    app.append(h("main", { class: "page center" },
      h("h1", { class: "serif" }, t("Kenangan telah tamat")),
      h("p", { class: "muted" }, t("Dinding kenangan {names} sudah ditutup dan datanya telah dipadam. Terima kasih kerana meraikan bersama kami.", { names: `${event.couple.first} & ${event.couple.second}` }))));
    return;
  }
  const ctx = { event, slug, go, rerender: render, mount: (cleanup) => (current.cleanup = cleanup) };
  const screens = { "": landing, create, wall, admin, slideshow, standee, keepsake, report, quiz };
  // settings (thank-you note, auto-approve mode) come from Firestore when the real store is on; do not wait long for them
  await Promise.race([Promise.resolve(getStore().preload?.(slug)), new Promise((r) => setTimeout(r, 1500))]);
  if (token !== renderToken) return;
  app.replaceChildren((screens[screen] || landing)(ctx));
  window.scrollTo(0, 0);
}

render();
