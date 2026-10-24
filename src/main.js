import "./style.css";
import { getEvent, applyTheme } from "./lib/events.js";
import { h } from "./lib/dom.js";
import { landing } from "./screens/landing.js";
import { create } from "./screens/create.js";
import { wall } from "./screens/wall.js";
import { admin } from "./screens/admin.js";

// Routes: /<slug>  /<slug>/create  /<slug>/wall  /<slug>/admin     ("/" opens the demo)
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
  const event = getEvent(slug);
  app.replaceChildren();
  if (!event) {
    app.append(h("main", { class: "page center" }, h("h1", { class: "serif" }, "Kenangan tidak dijumpai"), h("p", {}, "Sila imbas semula kod QR di majlis.")));
    return;
  }
  applyTheme(event);
  const ctx = { event, slug, go, mount: (cleanup) => (current.cleanup = cleanup) };
  const screens = { "": landing, create, wall, admin };
  app.append((screens[screen] || landing)(ctx));
  window.scrollTo(0, 0);
}

render();
