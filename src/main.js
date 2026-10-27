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
import { account } from "./screens/account.js";
import { report } from "./screens/report.js";
import { quiz } from "./screens/quiz.js";
import { t } from "./lib/i18n.js";
import { statusPage } from "./screens/status.js";

// Routes: /<slug>  /<slug>/create  /wall  /admin  /slideshow  /standee  /keepsake  /report  /quiz     /join (event code)     /app (the couple's account, new API only)     /studio (Warkah admin)     ("/" opens the demo)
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
  if (slug === "app") { app.append(account({ go, path: path.split("/").filter(Boolean).slice(1) })); return; }
  app.append(h("main", { class: "page center loading", "aria-label": t("Memuatkan…") }, h("img", { class: "seal", src: "/brand/seal.png", alt: "" })));
  const event = await loadEvent(slug);
  if (token !== renderToken) return;   // the guest already moved on
  app.replaceChildren();
  if (!event) {
    app.append(statusPage({ go, title: t("Kenangan tidak dijumpai"), text: t("Tiada majlis dengan pautan ini. Semak semula pautan atau kod pada standee.") }));
    return;
  }
  applyTheme(event);
  if (isExpired(event)) {
    app.append(statusPage({ go, title: t("Warkah ini telah dimeterai"), text: t("Dinding kenangan {names} sudah ditutup dan datanya telah dipadam. Terima kasih kerana meraikan bersama kami.", { names: `${event.couple.first} & ${event.couple.second}` }) }));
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
