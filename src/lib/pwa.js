import { h, icon } from "./dom.js";
import { t } from "./i18n.js";

// The installable app for hosts and Warkah staff (one app: staff reach /app/admin from it). Guests never need an app, so the manifest
// and the service worker (public/sw.js) are attached on the owner pages only and a guest page is never offered for install.
const OWNER_SCREENS = new Set(["admin", "standee", "keepsake", "report"]);
const DISMISSED = "kenang-install-dismissed", DISMISS_DAYS = 30;

export function isOwnerPath(pathname) {
  const [slug = "", screen = ""] = pathname.split("/").filter(Boolean);
  return slug === "app" || (slug !== "" && slug !== "demo" && OWNER_SCREENS.has(screen));
}

export const isIos = (nav) => /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1); // an iPad says it is a Mac
export const recentlyDismissed = (saved, now) => Number(saved) > 0 && now - Number(saved) < DISMISS_DAYS * 86_400_000;
const isInstalled = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

let promptEvent = null; // Chrome, Edge and Android hand over their install question once; it is asked from our own button
let ownerPage = false, registered = false;
const listeners = new Set();
const changed = () => listeners.forEach((fn) => fn());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); promptEvent = event; changed(); });
  window.addEventListener("appinstalled", () => { promptEvent = null; changed(); });
  window.addEventListener("online", showConnection);
  window.addEventListener("offline", showConnection);
}

/** Called by the router on every page. */
export function syncPwa(pathname) {
  ownerPage = isOwnerPath(pathname);
  const link = document.head.querySelector('link[rel="manifest"]');
  if (ownerPage && !link) document.head.append(h("link", { rel: "manifest", href: "/app.webmanifest" }));
  if (!ownerPage) link?.remove();
  showConnection();
  if (ownerPage && !registered && import.meta.env.PROD && "serviceWorker" in navigator) {
    registered = true;
    navigator.serviceWorker.register("/sw.js").catch((e) => { registered = false; console.warn("service worker not registered", e); });
  }
}

/** A bar while an owner page is open without a connection: approvals need the server. */
function showConnection() {
  const bar = document.querySelector(".wk-offline");
  if (!ownerPage || navigator.onLine !== false) { bar?.remove(); return; }
  if (!bar) document.body.append(h("p", { class: "wk-offline", role: "status" }, t("Tiada sambungan internet. Perubahan tidak dapat disimpan.")));
}

/** The "install" card on Majlis saya. Hidden when installed, recently closed, or when this browser cannot install. */
export function installCard() {
  const el = h("section", { class: "wk-install", "aria-label": t("Pasang aplikasi"), hidden: true });
  const close = () => { try { localStorage.setItem(DISMISSED, String(Date.now())); } catch { /* private mode */ } closed = true; draw(); };
  let closed = false;
  try { closed = recentlyDismissed(localStorage.getItem(DISMISSED), Date.now()); } catch { /* private mode */ }
  const install = async () => {
    const event = promptEvent; if (!event) return;
    promptEvent = null; // it can be asked only once
    try { await event.prompt(); if ((await event.userChoice).outcome === "dismissed") return close(); } catch (e) { console.warn("install prompt", e); }
    draw();
  };
  function draw() {
    const ios = isIos(navigator);
    el.hidden = closed || isInstalled() || !(promptEvent || ios);
    if (el.hidden) { el.replaceChildren(); return; }
    el.replaceChildren(
      h("img", { src: "/pwa/icon-192.png", alt: "", width: 48, height: 48 }),
      h("div", { class: "wk-install-text" }, h("strong", {}, t("Pasang aplikasi Warkah Kenang")),
        h("p", {}, promptEvent ? t("Buka majlis anda terus dari skrin utama.") : t("Tekan butang Kongsi pada pelayar, kemudian pilih Tambah ke Skrin Utama. Anda mungkin perlu log masuk semula dalam aplikasi."))),
      ...(promptEvent ? [h("button", { type: "button", class: "wk-btn-primary", onclick: install }, t("Pasang"))] : []),
      h("button", { type: "button", class: "wk-install-close", "aria-label": t("Tutup"), onclick: close }, icon("close")));
  }
  listeners.add(draw); el.cleanup = () => listeners.delete(draw);
  draw();
  return el;
}
