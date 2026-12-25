import { h, icon, toast } from "./dom.js";
import { getLang, t } from "./i18n.js";
import { uiDialog } from "./ui.js";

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
let ownerPage = false, registered = false, navigate = null;
const listeners = new Set();
const changed = () => listeners.forEach((fn) => fn());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); promptEvent = event; changed(); });
  window.addEventListener("appinstalled", () => { promptEvent = null; changed(); });
  window.addEventListener("online", showConnection);
  window.addEventListener("offline", showConnection);
  // A tapped notification, when the app is already open (public/sw.js).
  navigator.serviceWorker?.addEventListener("message", ({ data, ports }) => {
    if (data?.type === "kenang-owner") ports[0]?.postMessage(ownerPage);
    if (data?.type === "kenang-open" && isOwnerPath(new URL(data.path, location.origin).pathname)) navigate?.(data.path);
  });
}

/** Called by the router on every page. */
export function syncPwa(pathname, go) {
  navigate = go;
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
function installCard(onDraw) {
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
    onDraw();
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

/* ---------- notifications (api/src/routes/push.ts) ---------- */

const PUSH_DISMISSED = "kenang-push-dismissed";
let renewal = null; // { userId, on }: this visit's answer from the API about this device
const sameKey = (buffer, key) => btoa(String.fromCharCode(...new Uint8Array(buffer || []))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") === key;
const row = (sub) => { const { endpoint, keys } = sub.toJSON(); return { endpoint, p256dh: keys.p256dh, auth: keys.auth, lang: getLang() }; };
const localSubscription = async () => (await navigator.serviceWorker?.getRegistration("/"))?.pushManager?.getSubscription() ?? null;

/** Once per visit and account: tells the API this device is still here. If the device was switched on by another account, it is switched off. */
export function renewPush(api, user) {
  if (!api?.push || !user) return Promise.resolve(false);
  if (renewal?.userId !== user.id) {
    const mine = renewal = { userId: user.id, on: (async () => {
      const sub = await localSubscription();
      if (!sub || Notification.permission !== "granted") return false;
      const { on } = await api.push.save({ ...row(sub), renew: true });
      if (!on) await sub.unsubscribe();
      return on;
    })().catch((e) => { console.warn("notifications not renewed", e); if (renewal === mine) renewal = null; return false; }) };
  }
  return renewal.on;
}

/** Signing out: nothing more arrives on this device, even if the API could not be told. */
export async function forgetPush() {
  renewal = null;
  try { await (await localSubscription())?.unsubscribe(); } catch (e) { console.warn("notifications not removed", e); }
}

/** "hidden" (not set up on the server) | "install" (iPhone: only the installed app may) | "unsupported" | "denied" | "on" | "off" */
async function pushState(api, user) {
  if (!api?.push || !user || !(await api.push.key())) return "hidden";
  if (!("PushManager" in window) || !("Notification" in window)) return isIos(navigator) && !isInstalled() ? "install" : "unsupported";
  if (!(await navigator.serviceWorker?.getRegistration("/"))) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return (await renewPush(api, user)) ? "on" : "off";
}

async function turnOn(api, user) {
  if (await Notification.requestPermission() !== "granted") return; // first, while the tap still counts as the person's own
  const key = await api.push.key(), reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameKey(sub.options.applicationServerKey, key)) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  try { await api.push.save(row(sub)); } catch (e) { await sub.unsubscribe(); throw e; }
  renewal = { userId: user.id, on: Promise.resolve(true) };
}
async function turnOff(api, user) {
  const sub = await localSubscription();
  if (sub) { await api.push.remove(sub.endpoint); await sub.unsubscribe(); }
  renewal = { userId: user.id, on: Promise.resolve(false) };
}

const pushText = (state, user) => ({
  off: user.role === "admin" ? t("Terima makluman pendaftaran baharu, permintaan naik taraf dan bayaran, serta kenangan yang menunggu kelulusan.") : t("Kami maklumkan apabila ada kenangan menunggu kelulusan, paling kerap setiap 10 minit."),
  on: t("Notifikasi dihidupkan pada peranti ini."),
  denied: t("Notifikasi disekat. Benarkan notifikasi untuk Warkah Kenang dalam tetapan telefon atau pelayar, kemudian buka semula halaman ini."),
  install: t("Pada iPhone, pasang aplikasi dahulu: tekan Kongsi, kemudian Tambah ke Skrin Utama. Buka aplikasi itu untuk menghidupkan notifikasi."),
  unsupported: t("Pelayar ini tidak menyokong notifikasi."),
  hidden: t("Notifikasi belum tersedia.")
})[state];

/** The switch itself, shared by the card and the dialog. `after` runs when the state may have changed. */
function pushButton(api, user, state, after) {
  if (state !== "on" && state !== "off") return null;
  const label = state === "off" ? t("Hidupkan") : t("Matikan");
  const button = h("button", { type: "button", class: state === "off" ? "wk-btn-primary" : "wk-btn" }, label);
  button.addEventListener("click", async () => {
    button.disabled = true; button.textContent = t("Sebentar…"); // a new browser can take many seconds to register
    let failed = false;
    try { await (state === "off" ? turnOn : turnOff)(api, user); } catch (e) { console.warn("notifications", e); failed = true; }
    button.disabled = false; button.textContent = label;
    if (failed) toast(t("Tidak dapat menukar notifikasi. Cuba lagi.")); else after();
  });
  return button;
}

/** Account menu > Notifikasi: every state, with what to do about it. */
export function pushDialog(api, user) {
  const content = h("div", { class: "wk-push" }, h("p", { role: "status" }, t("Memuatkan…")));
  const draw = async () => {
    let state;
    try { state = await pushState(api, user); } catch (e) { console.warn("notifications", e); content.replaceChildren(h("p", { role: "alert" }, t("Tidak dapat memuatkan notifikasi. Cuba lagi."))); return; }
    const button = pushButton(api, user, state, draw);
    content.replaceChildren(h("p", { role: "status" }, pushText(state, user)), ...(button ? [button] : []));
  };
  const dialog = uiDialog({ title: t("Notifikasi"), content, onClose: () => queueMicrotask(() => dialog.destroy()) });
  dialog.open();
  draw();
}

function pushCard(api, user) {
  const el = h("section", { class: "wk-install", "aria-label": t("Notifikasi"), hidden: true });
  let state = null, blocked = false, closed = false;
  try { closed = recentlyDismissed(localStorage.getItem(PUSH_DISMISSED), Date.now()); } catch { /* private mode */ }
  const draw = () => { el.hidden = blocked || closed || state !== "off"; };
  const load = async () => {
    try { state = await pushState(api, user); } catch (e) { console.warn("notifications", e); return; }
    if (state === "off") el.replaceChildren(h("span", { class: "wk-install-icon", "aria-hidden": "true" }, icon("bell")),
      h("div", { class: "wk-install-text" }, h("strong", {}, t("Hidupkan notifikasi")), h("p", {}, pushText("off", user))),
      pushButton(api, user, "off", () => { load(); if (Notification.permission === "granted") toast(t("Notifikasi dihidupkan pada peranti ini.")); }),
      h("button", { type: "button", class: "wk-install-close", "aria-label": t("Tutup"), onclick: () => { try { localStorage.setItem(PUSH_DISMISSED, String(Date.now())); } catch { /* private mode */ } closed = true; draw(); } }, icon("close")));
    draw();
  };
  load();
  return { el, block: (value) => { blocked = value; draw(); } };
}

/** Majlis saya: one suggestion at a time, installing first, then notifications. */
export function ownerCards(api, user) {
  const push = pushCard(api, user);
  let install = null;
  install = installCard(() => queueMicrotask(() => push.block(!install.hidden)));
  const el = h("div", {}, install, push.el);
  el.cleanup = install.cleanup;
  return el;
}
