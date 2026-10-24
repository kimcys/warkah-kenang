import "./style.css";
import { getEvent, applyTheme } from "./lib/events.js";
import { h } from "./lib/dom.js";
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
  const ctx = { event, slug, go, mount: (cleanup) => (current.cleanup = cleanup) };
  const screens = { "": landing, create, wall, admin, slideshow, standee, keepsake };
  app.append((screens[screen] || landing)(ctx));
  window.scrollTo(0, 0);
}

render();
