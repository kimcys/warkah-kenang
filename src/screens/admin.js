import {wishNote} from '../lib/wish-note.js';
import { kindInfo } from "../../shared/event-kinds.ts";
import { displayNames } from "../lib/names.js";
import { DASHBOARD_SECTIONS, accountEventPath, dashboardPath, eventEditorPath, eventToolPath, guestPreviewPath, screenPreviewPath } from "../lib/dashboard-navigation.js";
import { createSettingsAutosave } from "../lib/settings-editor.js";
import { uiDialog } from "../lib/ui.js";
import { DESIGNED_STRIP_IDS, LEGACY_STRIP_IDS, STARTER_STRIP_IDS, proposeStripAdoption } from "../lib/strip-catalog.js";
import { createApprovalSetting } from "../lib/approval-setting.js";
import { demoNotice } from "../lib/demo-notice.js";
import { h, icon, toast } from "../lib/dom.js";
import { getStore, isSecured } from "../lib/store.js";
import { shrink, polaroid, toneOf, frameSample, frameGuide } from "../lib/frames.js";
import { FRAME_BLURBS, FRAME_IDS, FRAME_NAMES, effectiveFrames, isStripFrame } from "../lib/frame-list.js";
import { openMemorySheet } from "./wall.js";
import { expiresAt, daysLeft, removesAt } from "../lib/expiry.js";
import { feature } from "../lib/events.js";
import { packageName } from "../lib/packages.js";
import { buildKeepsakeZip, saveBlob } from "../lib/export.js";
import { mergeVoiceNotes, clock } from "../lib/voice-merge.js";
import { buildReel } from "../lib/reel.js";
import { quizFor } from "../lib/quiz.js";
import { confirmDialog } from "../lib/confirm.js";
import { bucketOf, keepSelection, moveCursor, swipeAction, toggleAll, undoGroups } from "../lib/review.js";
import { WALL_LAYOUTS, WALL_SECONDS, normalizeWall } from "../lib/wall.js";
import { googleProblem, signInView } from "./signin.js";
import { t, getLang, langLinks } from "../lib/i18n.js";
import { brandLock } from "../lib/brand.js";
import { todayMyt } from "../lib/account-form.js";
import { reducedMotion } from "../lib/motion.js";
import { readSetup, browserSetupStorage, setupStatus, setupLinks } from "../lib/setup-progress.js";
import { setupChecklist } from "../lib/setup-checklist.js";
import { uploadsNotice } from "../lib/uploads-notice.js";
import { countUp, fillBar, leaveRow } from "../lib/gsap-motion.js";
import { sealMark } from "../lib/lottie-seal.js";

// The couple's page. Demo store: open to anyone on this phone. Firebase store: Google sign-in; the Firestore rules
// only let the emails in events/<slug>.owners read pending items, so anyone else who signs in is told so.
// Separate overview, setup, review, quiz, download and settings tabs.
export function admin(ctx) {
  const store = getStore();
  if (!isSecured(ctx.slug)) return adminPage(ctx);
  let active = true; ctx.mount(() => { active = false; });
  // Auth can resolve before the asynchronously loaded owner shell attaches this node.
  // Keep a stable host: replaceWith on a detached loading node loses the resolved page.
  const root = h("div", {}, h("main", { class: "page loading", "aria-label": t("Menyemak log masuk…") }, h("img", { class: "seal", src: "/brand/seal.webp", alt: "" })));
  store.whenAuth(ctx.slug).then((user) => { if (active) root.replaceChildren(user ? adminPage(ctx) : signInPage(ctx)); });
  return root;
}

function signInPage({ go, slug, event }, notOwner = "") {
  const target = location.pathname === `/${slug}/admin` ? `${location.pathname}${location.search}${location.hash}` : `/${slug}/admin`;
  return signInView({
    eyebrow: () => t("Dashboard Pasangan"), title: () => event ? `${displayNames(event.couple.first, event.couple.second)}` : t("Dashboard Pasangan"), error: notOwner || googleProblem() || "",
    emailCode: getStore().emailCode?.(slug), google: getStore().google, onDone: () => go(target),
    onSignIn: async () => { if (getStore().user) await getStore().signOut(); await getStore().signIn(); go(target); }
  });
}

const typeLabel = type => t({ photo: "Foto", strip: "Jalur gambar", message: "Ucapan", voice: "Nota suara", video: "Video", boomerang: "Boomerang" }[type] || type);

function adminPage({ event, slug, go, mount, beforeLeave }) {
  const store = getStore();
  const root = h("main", { class: "page adminpage wk-ui wk-dashboard" });
  let disposed = false;
  const body = h("div", { class: "tabbody" });
  const tabsEl = h("nav", { class: "atabs", "aria-label": t("Bahagian") });
  const modal = h("div", { class: "bar-host" });
  let all = [];
  const tabKey = `kenang-admintab-${slug}`;
  let tab = "ringkasan";
  try { const saved = sessionStorage.getItem(tabKey); if (saved) { tab = saved; sessionStorage.removeItem(tabKey); } } catch { /* private mode */ }
  const setupQuery = new URLSearchParams(location.search);
  if (["ringkasan", "semakan", "kuiz", "muat", "tetapan"].includes(setupQuery.get("tab"))) tab = setupQuery.get("tab");
  // "persediaan" (the setup checklist) lives on the overview now: that link opens the overview at the checklist. The quiz is for weddings only.
  let showSetup = setupQuery.get("tab") === "persediaan";
  if (showSetup || tab === "persediaan" || (tab === "kuiz" && !kindInfo(event.kind).quiz)) tab = "ringkasan";
  let focusMemory = setupQuery.get("memory");
  let pendView = "pending";
  let stackMode = false; try { stackMode = sessionStorage.getItem(`kenang-stack-${slug}`) === "1"; } catch { /* private mode */ }
  const doneNow = { ok: 0, no: 0 }; // what was decided in the stack this visit, for the "all reviewed" screen
  let selected = new Set();
  let player;
  let loaded = false;
  let loadError = false;
  let listRevision = 0;
  let loadRequest = 0;
  let approvalController = null;
  let updateApproval = null;
  let quizDraft = null;
  let quizOpen = 0;
  let settingsView = null;
  let refreshCoupleCapacity = () => {};
  let quizBusy = false, quizStatus = "";
  const settingsGroups = new Map();
  const settingsIndex = new Map();

  const settings = () => store.getSettings(slug);
  const approved = () => all.filter((m) => bucketOf(m) === "approved" && !m.private);
  const privateMemories = () => all.filter(m => m.private);
  const received = () => all.filter(m => m.status === "approved");
  const pending = () => all.filter((m) => bucketOf(m) === "pending" && !m.private);
  const hidden = () => all.filter((m) => bucketOf(m) === "hidden" && !m.private);

  const settingBindings = new Map();
  const autosave = createSettingsAutosave({ initial: { frames: effectiveFrames(event.frameIds, null), wall: normalizeWall(event.wall), thanks: settings().thanks || "" },
    write: async (key, next) => { const value = key === "thanks" ? next.trim() : next; await store.setSettings(slug, { [key]: value }); return { value }; },
    onChange: (key, state) => settingBindings.get(key)?.(state),
    onSaved: (key, next, before, latest) => {
      if (key === "wall") event.wall = next;
      if (key === "frames") event.frameIds = [...next];
      if (latest && JSON.stringify(before) !== JSON.stringify(next)) offerUndo(t("Tetapan disimpan"), async () => {
        autosave.field(key).edit(before); if (!(await autosave.flush())) throw new Error("save_failed");
      });
      emitState();
    }
  });
  beforeLeave?.(async () => {
    if (await autosave.flush()) return true;
    return confirmDialog({ title: t("Tinggalkan halaman?"), text: t("Beberapa perubahan belum disahkan. Cuba simpan sebelum meninggalkan halaman ini."), confirmLabel: t("Tinggalkan"), danger: true });
  });
  const onUnload = e => { if (autosave.unsettled || approvalController?.state.phase === "saving") { e.preventDefault(); e.returnValue = ""; } };
  window.addEventListener("beforeunload", onUnload);
  mount(() => window.removeEventListener("beforeunload", onUnload));
  const emitState = () => {
    const status = setupStatus(event, settings(), readSetup(browserSetupStorage(), slug), loaded && !loadError ? all : null);
    root.dataset.tab = tab; root.dataset.pending = loaded ? String(pending().length) : "…"; root.dataset.ready = `${status.done}/${status.total}`;
    root.dispatchEvent(new CustomEvent("wk-dashboard-state", { bubbles: true }));
  };
  const load = async () => {
    const request = ++loadRequest;
    // A refresh started before an approval must not replace the newer local count.
    let waiting;
    do { waiting = chain; await waiting; } while (waiting !== chain);
    const revision = listRevision;
    try {
      const memories = await store.listMemories(slug);
      if (disposed || request !== loadRequest || revision !== listRevision) return;
      all = memories; loaded = true; loadError = false;
    } catch (err) {
      if (disposed || request !== loadRequest || revision !== listRevision) return;
      console.error(err);
      if (![401, 403, 404].includes(err?.status)) { loadError = true; render(); return; }
      root.replaceWith(signInPage({ go, slug, event }, t("{email} bukan pemilik majlis ini. Cuba e-mel lain atau hubungi Warkah melalui e-mel.", { email: store.user?.email || t("E-mel ini") })));
      return;
    }
    if (focusMemory) { const memory = all.find((m) => m.id === focusMemory); if (memory) pendView = memory.private ? "private" : bucketOf(memory); }
    selected = keepSelection(selected, currentList().filter(m => !m.private).map(m => m.id)); // never refilled: nothing is approved unless the couple ticks it
    render();
    if (focusMemory) { const row = [...root.querySelectorAll(".rrow-item")].find((el) => el.dataset.id === focusMemory); row?.querySelector(".rowmain")?.focus(); row?.scrollIntoView({ block: "center" }); focusMemory = null; }
  };

  /* ---------- tabs ---------- */
  const TABS = () => DASHBOARD_SECTIONS.filter(([id]) => id !== "kuiz" || kindInfo(event.kind).quiz).map(([id, label]) => [id, id === "semakan" && pending().length ? t("Semakan · {n}", { n: pending().length }) : t(label)]);
  const freeAllowance = h("p", { class: "free-allowance", role: "status", hidden: event.memoryCap == null });
  const pendingShortcut = h("button", { type: "button", class: "approval-queue-link", onclick: () => openPending() });
  function openPending() {
    tab = "semakan"; pendView = "pending"; selecting = false; cursor = -1;
    render(); window.scrollTo(0, 0); load();
  }
  const render = () => {
    if (disposed) return;
    if (location.pathname === `/${slug}/admin`) { const url = new URL(location.href); url.searchParams.set("tab", tab); if (tab !== "semakan") url.searchParams.delete("memory"); if (tab !== "tetapan") url.hash = ""; history.replaceState(history.state, "", url); }
    if (event.memoryCap != null) freeAllowance.textContent = loaded && !loadError
      ? t("Semua ciri · {used}/{cap} kiriman tersimpan. Kiriman menunggu, tersembunyi, peribadi dan ujian turut dikira. Memadam kiriman membebaskan satu tempat.", { used: all.length, cap: event.memoryCap })
      : t("Pelan percuma: semua ciri, sehingga {n} kiriman keseluruhan bagi majlis ini.", { n: event.memoryCap });
    if (event.memoryCap != null && Number.isFinite(expiresAt(event))) {
      // the wall locks on one date and everything is deleted on a later one: "download before" is always the later one
      freeAllowance.textContent += " " + (expiresAt(event) <= Date.now() ? t("Dinding telah ditutup pada {date}.", { date: longDate(expiresAt(event)) }) : t("Dinding ditutup pada {date}.", { date: longDate(expiresAt(event)) }))
        + (Number.isFinite(removesAt(event)) ? " " + t("Semua kenangan dipadam secara automatik pada {date}. Muat turun sebelum tarikh itu.", { date: longDate(removesAt(event)) }) : "");
    }
    pendingShortcut.disabled = !loaded;
    pendingShortcut.replaceChildren(icon("check"), h("span", {}, t("Semak kenangan")), h("strong", {}, loaded ? t("{n} menunggu", { n: pending().length }) : t("Memuatkan…")));
    tabsEl.replaceChildren(...TABS().map(([k, label]) => h("button", { class: k === tab ? "on" : "", "aria-current": k === tab ? "page" : null, onclick: () => { tab = k; selecting = false; cursor = -1; render(); window.scrollTo(0, 0); } }, label)));
    body.dataset.tab = tab; // lets the desktop layout lay each tab out in its own way
    body.replaceChildren(...[
      loadError ? h("div", { class: "approval-load-error", role: "alert" }, h("p", {}, t("Tidak dapat menyegarkan kenangan. Bilangan yang dipaparkan ialah daripada muatan terakhir.")), h("button", { type: "button", class: "btn light slim", onclick: load }, t("Cuba lagi"))) : null,
      ...({ ringkasan: summary, semakan: review, kuiz: quizEditor, muat: downloads, tetapan: settingsTab }[tab])()
    ].filter(Boolean));
    refreshCoupleCapacity();
    emitState();
    modal.replaceChildren(...(tab === "semakan" && pendView !== "private" && selecting && currentList().length ? [reviewBar()] : []));
  };

  /** "16 Mac 2027": the lock and removal dates, said the same way everywhere on the dashboard. */
  function longDate(ms) { return new Date(ms).toLocaleDateString(getLang() === "en" ? "en-MY" : "ms-MY", { timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "long", year: "numeric" }); }
  /** "Semua kenangan dipadam secara automatik pada …", or nothing for the demo. */
  const removalLine = () => Number.isFinite(removesAt(event)) ? t("Semua kenangan dipadam secara automatik pada {date}. Muat turun sebelum tarikh itu.", { date: longDate(removesAt(event)) }) : "";
  const stat = (n, label, big) => h("div", { class: big ? "stat big" : "stat" }, h("strong", {}, String(n)), h("span", {}, label));
  const pageIntro = (title, description) => h("header", { class: "wk-dash-intro" }, h("h1", {}, title), h("p", {}, description));
  const section = (title, ...nodes) => h("section", { class: "panel" }, title ? h("h2", {}, title) : null, ...nodes);
  const eyebrow = (text) => h("p", { class: "eyebrow section-label" }, text);

  const canEditEvent = slug !== "demo" && Boolean(store.emailCode?.(slug) && store.account?.listWeddings);
  async function openEventEditor(returnTab = "ringkasan") {
    const path = eventEditorPath(await store.account.listWeddings(), slug, returnTab);
    if (!path) throw new Error("event_not_found");
    go(path);
  }

  /* ---------- Ringkasan ---------- */
  // The dashboard leads with what needs the couple now: the oldest memory waiting, and what is on the TV. Under it, what the phase of the
  // wedding asks for (before: get ready; after: keep the memories), the numbers in one line, and the tools as quiet links.
  const hhmm = (ms) => new Date(ms).toLocaleTimeString("ms-MY", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kuala_Lumpur" });
  const gapDays = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
  const oldestFirst = () => [...pending()].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  function waitingMedia(m) {
    if (m.type === "message") return wishNote({message:m.message,tone:toneOf(m),className:"wait-wish"});
    if (m.type === "photo" || m.type === "strip") return h("div", { class: "wait-pic" }, h("img", { src: m.mediaUrl, alt: "" }));
    if (m.type === "video" || m.type === "boomerang") return h("div", { class: "wait-pic dark" }, h("video", { src: m.mediaUrl, controls: true, playsinline: true, preload: "metadata" }));
    return h("div", { class: "wait-voice" }, icon("voice"), h("audio", { src: m.mediaUrl, controls: true, preload: "metadata" }));
  }
  function summary() {
    const ok = approved().filter((m) => !m.private);
    const guests = new Set(all.filter((m) => m.source !== "couple").map((m) => (m.name || "").trim().toLowerCase()).filter(Boolean));
    const left = daysLeft(event);
    const at = expiresAt(event);
    const today = todayMyt();
    const dateLabel = (iso) => (iso ? iso.split("-").reverse().join(".") : "");
    const phase = event.date && event.date > today ? "before" : event.date && event.date < today ? "after" : "during";
    const waiting = pending().length;
    const top = oldestFirst()[0];
    const closeDate = at ? new Date(at).toLocaleDateString(getLang() === "en" ? "en-MY" : "ms-MY", { day: "numeric", month: "short", timeZone: "Asia/Kuala_Lumpur" }) : "";
    const eyebrowText = phase === "before" ? t("{n} hari lagi · {date}", { n: gapDays(today, event.date), date: dateLabel(event.date) })
      : phase === "after" ? t("{n} hari selepas majlis", { n: gapDays(event.date, today) }) : t("Majlis sedang berlangsung");
    const full = event.memoryCap != null && loaded && all.length >= event.memoryCap;
    const ended = Number.isFinite(at) && at <= Date.now();
    const removalLeft = Number.isFinite(removesAt(event)) ? Math.max(0, Math.ceil((removesAt(event) - Date.now()) / 86_400_000)) : null;
    const headline = ended ? t("Akses majlis telah tamat. Simpan kenangan anda.") : full ? t("Ruang kiriman percuma sudah penuh.") : event.uploadsOpen === false ? (uploadsNotice(event)?.kind === "off" ? t("Muat naik tetamu ditutup.") : uploadsNotice(event).title + ".") : waiting ? t("{n} kenangan menunggu anda.", { n: waiting }) : t("Tiada kenangan menunggu kelulusan.");
    const sub = waiting ? t("Luluskan untuk dipaparkan di dinding majlis. Kiriman yang menunggu belum boleh dilihat oleh tetamu lain.")
      : phase === "after" && closeDate && ended ? `${t("Dinding telah ditutup pada {date}.", { date: closeDate })} ${removalLine()}`.trim()
      : phase === "after" && closeDate ? `${t("Dinding ditutup pada {date}.", { date: closeDate })} ${removalLine()}`.trim() : t("Kenangan baharu akan muncul di sini.");
    const recent = ok.filter((m) => (m.type === "photo" || m.type === "strip") && m.mediaUrl).slice(0, 3);

    const waitPanel = h("section", { class: "db-panel db-wait" },
      h("div", { class: "db-ph" }, h("h2", {}, t("Menunggu anda")), h("span", {}, waiting ? t("Terlama dahulu") : "")),
      top ? h("div", { class: "db-top" }, waitingMedia(top),
        h("div", { class: "db-topinfo" },
          h("b", {}, top.name || t("Tetamu")), h("span", {}, `${hhmm(top.createdAt)} · ${typeLabel(top.type)}`), top.message && top.type !== "message" ? h("em", {}, `\u201c${top.message}\u201d`) : null,
          h("div", { class: "db-btns" },
            h("button", { type: "button", class: "hv-btn", onclick: () => approve([top.id]) }, icon("check"), t("Lulus ke dinding")),
            h("button", { type: "button", class: "hv-btn light", onclick: () => takeAway([top.id], false) }, icon("hide"), t("Sembunyi"))),
          h("button", { type: "button", class: "db-more", onclick: openPending }, t("Buka semakan penuh"), icon("arrow"))))
        : h("p", { class: "db-empty" }, t("Semua sudah disemak. Kenangan baharu akan muncul di sini.")));
    const tvPanel = h("section", { class: "db-panel db-tv" },
      h("div", { class: "db-ph" }, h("h2", {}, t("Pada skrin majlis")), h("span", { class: "db-live" }, h("i", {}), `${ok.length} ${t("di dinding")}`)),
      h("div", { class: "db-thumbs" }, ...(recent.length ? recent : [null, null, null]).map((m, i) => h("div", { class: "tp", style: `--r:${[-3, 2, -2][i]}deg` }, m ? h("img", { src: m.mediaUrl, alt: "" }) : null))),
      h("a", { class: "hv-btn light", href: screenPreviewPath(slug, tab), target: "_blank", rel: "noopener" }, icon("tv"), t("Buka paparan TV")));

    const row = (title, detail, cta, fn) => h(typeof fn === "string" ? "a" : "button", { ...(typeof fn === "string" ? { href: fn, target: "_blank", rel: "noopener" } : { type: "button", onclick: fn }), class: "db-row" }, h("span", { class: "t" }, h("b", {}, title), h("small", {}, detail)), h("span", { class: "c" }, cta, icon("arrow")));
    const phaseRows = phase === "before" ? h("div", { class: "db-rows" },
        row(t("Semak butiran majlis"), t("Nama, tarikh, tempat, gambar kulit"), t("Buat"), () => canEditEvent ? editButton.click() : go(guestPreviewPath(slug))),
        row(t("Cetak kad meja QR"), t("Kad meja dan standi"), t("Buat"), () => go(eventToolPath(slug, "standee", tab))),
        row(t("Uji paparan TV"), t("Buka di TV dewan, imbas sekali"), t("Buat"), screenPreviewPath(slug, tab)))
      : phase === "after" ? h("div", { class: "db-rows" },
        row(t("Muat turun semua"), t("ZIP · gambar, video, nota suara"), t("Muat turun"), () => { tab = "muat"; render(); window.scrollTo(0, 0); }),
        row(t("Cetak buku kenangan"), t("Dipilih daripada kenangan yang diluluskan"), t("Mula"), () => go(eventToolPath(slug, "keepsake", tab))),
        row(t("Laporan majlis"), t("Siapa menghantar apa, dan bila"), t("Buka"), () => go(eventToolPath(slug, "report", tab))))
      : null;
    const stat = (n, label) => h("div", { class: "stat" }, h("b", {}, String(n)), h("span", {}, label));
    const stats = h("section", { class: "db-stats", "aria-label": t("Ringkasan") },
      stat(ok.length, t("di dinding")), stat(guests.size, t("tetamu menghantar")), stat(waiting, t("menunggu")), stat(privateMemories().length, t("{n} peribadi untuk anda", { n: "" }).trim()));
    if (slug === "demo") return summaryV3({ ok, stats: [ok.length, guests.size, waiting, privateMemories().length], headline, sub, ended, full, waiting });
    // the setup checklist (details, approval, a test send, the QR code, the TV): before and on the day, or whenever it was asked for
    const checklist = phase !== "after" || showSetup
      ? h("div", { id: "persediaan" }, setupChecklist({ event, settings: settings(), memories: loaded && !loadError ? all : null, go, edit: canEditEvent ? () => editButton.click() : null }))
      : null;
    if (showSetup && checklist) { showSetup = false; requestAnimationFrame(() => checklist.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" })); }
    return [
      stats,
      h("div", { class: "db-head" }, h("span", { class: "db-eb" }, eyebrowText), h("h1", {}, headline), h("p", {}, sub),
        ended ? h("button", { class: "btn primary", onclick: () => { tab = "muat"; render(); } }, t("Muat turun kenangan")) : full ? h("button", { class: "btn primary", onclick: openPending }, t("Semak ruang kiriman")) : waiting ? h("button", { class: "btn primary", onclick: openPending }, t("Semak {n} kenangan", { n: waiting })) : null),
      // both dates, always: when the wall locks for guests, and when everything is deleted (the couple can download until then)
      slug === "demo" && at === null ? null : h("div", { class: `banner${(ended ? removalLeft !== null && removalLeft <= 7 : left !== null && left <= 3) ? " warn" : ""}` },
        h("span", {}, at === null ? t("Majlis demo: tidak tamat tempoh") : ended ? t("Dinding ditutup pada {date}.", { date: closeDate }) : t("Dinding aktif sehingga {date}", { date: closeDate }),
          at === null ? null : h("small", { class: "banner-removal" }, removalLine())),
        at === null ? null : h("b", {}, ended ? t("{n} hari lagi untuk muat turun", { n: removalLeft ?? 0 }) : t("{n} hari lagi", { n: left }))),
      event.uploadsOpen === false && at !== null && Date.now() <= at
        ? h("div", { class: "banner warn" }, h("span", {}, uploadsNotice(event)?.kind === "off" ? t("Muat naik ditutup. Tetamu tidak boleh menghantar kenangan baharu.") : `${uploadsNotice(event).title}. ${uploadsNotice(event).text}`), h("a", { class: "link", href: "#", onclick: (e) => { e.preventDefault(); tab = "tetapan"; render(); window.scrollTo(0, 0); } }, t("Buka tetapan")))
        : null,
      h("div", { class: "db-grid" }, waitPanel, tvPanel),
      checklist,
      checklist ? null : phaseRows,
      h("div", { class: "db-tools" }, tool("play", t("Pratonton skrin majlis"), screenPreviewPath(slug, tab)), tool("grid", t("Reka kod QR"), () => go(eventToolPath(slug, "standee", tab))),
        tool("book", t("Album"), () => go(eventToolPath(slug, "keepsake", tab))), tool("chart", t("Laporan"), () => go(eventToolPath(slug, "report", tab))))
    ];
  }
  // Demo (accepted redesign): eyebrow + four stat cards, one status card, then the readiness card beside the after-the-wedding cards.
  function summaryV3({ ok, stats, headline, sub, ended, full, waiting }) {
    const link = (href, label, cls = "wk-owner-act") => h("a", { class: cls, href, onclick: (e) => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); go(href); } }, label);
    const status = setupStatus(event, settings(), readSetup(browserSetupStorage(), slug), loaded && !loadError ? all : null);
    const links = setupLinks(slug);
    const rows = [
      ["details", t("Semak butiran majlis"), t("Semak"), guestPreviewPath(slug)],
      ["approval", t("Pilih cara kelulusan kenangan"), t("Tetapkan"), dashboardPath(slug, "tetapan")],
      ["test", t("Hantar satu kenangan ujian"), t("Cuba"), links.create],
      ["qr", t("Cetak standee kod QR"), t("Reka"), eventToolPath(slug, "standee", tab)]];
    const tick = () => { const span = h("span", { class: "v3-bx" }); span.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>'; return span; };
    const photos = ok.filter((m) => m.type === "photo" || m.type === "strip").length, wishes = ok.filter((m) => m.type === "message").length;
    const after = (ico, title, meta, onGo, href) => h("a", { class: "v3-card wk-owner-after", href, onclick: (e) => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); onGo(); } },
      h("span", { class: "wk-owner-after-ico" }, icon(ico)), h("span", { class: "wk-owner-after-tx" }, h("b", {}, title), h("span", { class: "v3-t-meta" }, meta)));
    const calm = !waiting && !ended && !full;
    return introMotion([
      h("section", { class: "wk-owner-block" }, h("span", { class: "v3-eyebrow" }, t("Ringkasan")),
        h("div", { class: "wk-owner-stats", "aria-label": t("Ringkasan")}, ...[[stats[0], t("di dinding")], [stats[1], t("tetamu menghantar")], [stats[2], t("menunggu")], [stats[3], t("{n} peribadi untuk anda", { n: "" }).trim()]].map(([n, label]) => h("div", { class: "v3-stat" }, h("b", {}, String(n)), h("span", {}, label))))),
      h("section", { class: `v3-card wk-owner-status${calm ? "" : " wk-owner-status-warn"}`, role: "status" },
        h("span", { class: "wk-owner-status-ico" }, icon(calm ? "check" : "images")),
        h("div", { class: "wk-owner-status-tx" }, h("h2", { class: "v3-t-h2" }, headline.replace(/\.$/, "")), h("span", { class: "v3-t-body" }, sub)),
        h("button", { type: "button", class: "v3-btn v3-btn-secondary v3-btn-sm wk-owner-status-btn", onclick: ended ? () => { tab = "muat"; render(); window.scrollTo(0, 0); } : openPending }, ended ? t("Muat turun kenangan") : t("Buka Semakan"))),
      h("div", { class: "wk-owner-cols" },
        h("section", { class: "v3-card wk-owner-ready", "aria-label": t("Sedia untuk majlis?") },
          h("div", { class: "wk-owner-ready-head" }, h("h2", { class: "v3-t-h2" }, t("Sedia untuk majlis?")), h("span", { class: "v3-t-body wk-owner-ready-n", role: "status" }, t("{done} / {total} langkah", { done: status.done, total: status.total }))),
          h("div", { class: "v3-progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(status.total), "aria-valuenow": String(status.done), "aria-label": t("{done} daripada {total} langkah siap", { done: status.done, total: status.total }) }, h("i", { style: `width:${status.total ? Math.round(status.done / status.total * 100) : 0}%` })),
          h("div", {}, ...rows.map(([key, label, cta, href]) => status.steps[key]
            ? h("div", { class: "v3-check v3-done" }, tick(), h("span", { class: "v3-tx" }, label), h("span", { class: "v3-tag v3-ok wk-owner-end" }, t("Siap")))
            : h("div", { class: "v3-check" }, h("span", { class: "v3-bx" }), h("span", { class: "v3-tx" }, label), link(href, cta)))),
          h("p", { class: "v3-t-meta" }, t("Pilihan: paparan TV di majlis melalui Skrin majlis."))),
        h("section", { class: "wk-owner-afterwrap" }, h("span", { class: "v3-eyebrow" }, t("Selepas majlis")),
          after("book", t("Album kenangan"), t("{photos} gambar · {wishes} ucapan · cetak PDF", { photos, wishes }), () => go(eventToolPath(slug, "keepsake", tab)), eventToolPath(slug, "keepsake", tab)),
          after("chart", t("Laporan kenangan"), t("Siapa, bila dan apa yang dikongsi"), () => go(eventToolPath(slug, "report", tab)), eventToolPath(slug, "report", tab)),
          after("download", t("Muat turun semua"), t("Fail ZIP asal resolusi penuh"), () => { tab = "muat"; render(); window.scrollTo(0, 0); }, dashboardPath(slug, "muat"))))
    ]);
  }
  // The summary's numbers count up and the setup bar fills the first time it shows in this visit (later redraws keep them still).
  let introPlayed = false;
  function introMotion(nodes) {
    if (introPlayed || !loaded) return nodes;
    introPlayed = true;
    requestAnimationFrame(() => { countUp(nodes.flatMap((n) => [...n.querySelectorAll(".wk-owner-stats b")])); fillBar(nodes.map((n) => n.querySelector?.(".v3-progress > i")).find(Boolean)); });
    return nodes;
  }
  const tool = (ico, label, fn) => h(typeof fn === "string" ? "a" : "button", { ...(typeof fn === "string" ? { href: fn, target: "_blank", rel: "noopener" } : { type: "button", onclick: fn }), class: "toolbtn" }, icon(ico), label);

  /* ---------- Semakan ---------- */
  const thumbOf = (m) => {
    if (m.mediaUrl && (m.type === "photo" || m.type === "strip")) return h("div", { class: "thumb" }, h("img", { src: m.mediaUrl, alt: "" }));
    if (m.type === "video" || m.type === "boomerang") return h("div", { class: "thumb dark" }, icon("play"));
    if (m.type === "voice") return h("div", { class: "thumb ink" }, icon("mic"));
    return h("div", { class: `thumb tone-${toneOf(m)} wish` }, icon("pen"));
  };

  // Changing a memory's status shows at once on the screen, and can be undone for six seconds. If the change cannot be saved the memory
  // goes back where it was, with the reason. Nothing is asked first: Padam (in the memory sheet) is the only action that cannot be undone.
  let selecting = false;
  let cursor = -1;
  const undoBar = h("div", { class: "ed-undo", hidden: true, role: "status" });
  let undoTimer = 0;
  let lastUndo = null;
  const offerUndo = (label, run) => {
    clearTimeout(undoTimer);
    lastUndo = async () => { undoBar.hidden = true; clearTimeout(undoTimer); lastUndo = null; try { await run(); toast(t("Dibuat asal")); } catch (err) { console.error(err); toast(t("Tidak dapat membuat asal. Cuba lagi.")); } };
    undoBar.replaceChildren(h("span", {}, label), h("button", { type: "button", onclick: () => lastUndo?.() }, t("Buat asal"), tab === "semakan" ? [" ", h("kbd", {}, "Z")] : null));
    undoBar.hidden = false;
    undoTimer = setTimeout(() => { undoBar.hidden = true; lastUndo = null; }, 6000);
  };
  const memoryVersions = new Map();
  const setLocal = (ids, status) => { listRevision++; for (const m of all) if (ids.includes(m.id)) { m.status = status; memoryVersions.set(m.id, (memoryVersions.get(m.id) || 0) + 1); } };
  const putBack = (prev, ids) => { const task = chain.then(async () => { for (const g of undoGroups(prev, ids)) { await store.setStatusMany(slug, g.ids, g.status); setLocal(g.ids, g.status); } selected = keepSelection(selected, currentList().filter(m => !m.private).map(m => m.id)); render(); }); chain = task.catch(() => {}); return task; };
  let chain = Promise.resolve();
  const change = (ids, to, label) => {
    const prev = new Map(ids.map((id) => [id, all.find((m) => m.id === id)?.status]));
    const changed = ids.filter((id) => prev.get(id) && prev.get(id) !== to);
    if (!changed.length) return;
    setLocal(changed, to);
    const versions = new Map(changed.map(id => [id, memoryVersions.get(id)]));
    selected = keepSelection(selected, currentList().filter(m => !m.private).map(m => m.id));
    if (!currentList().length) selecting = false;
    cursor = Math.min(cursor, Math.max(0, currentList().length - 1));
    render();
    chain = chain.then(async () => {
      try { await store.setStatusMany(slug, changed, to); offerUndo(label, () => putBack(prev, changed)); } catch (err) {
        console.error(err);
        if (err?.status === 401 || err?.code === "unauthorized") {
          try { sessionStorage.setItem(tabKey, tab); } catch { /* private mode */ }
          root.replaceWith(signInPage({ go, slug, event }, t("Sesi anda telah tamat. Log masuk semula untuk meneruskan di tempat yang sama.")));
          return;
        }
        for (const [id, status] of prev) if (changed.includes(id) && versions.get(id) === memoryVersions.get(id)) setLocal([id], status);
        render();
        toast(err instanceof TypeError ? t("Tiada sambungan internet. Kenangan dikembalikan ke tempat asal.") : t("Tidak dapat menukar. Kenangan dikembalikan ke tempat asal."));
        // A large bulk request may have saved some batches before failing. Reconcile
        // after this queue settles instead of leaving every row rolled back locally.
        queueMicrotask(() => { load(); });
      }
    });
  };
  const approve = (ids) => change(ids, "approved", t("Diluluskan {n}", { n: ids.length }));
  const takeAway = (ids, wasLive) => change(ids, "rejected", wasLive ? t("Disembunyikan {n}", { n: ids.length }) : t("Ditolak {n}", { n: ids.length }));
  const currentList = () => (pendView === "private" ? privateMemories() : pendView === "pending" ? oldestFirst() : pendView === "approved" ? approved() : hidden());

  // swipe right to approve, left to take away; press and hold to start choosing several
  function queueRow(m, i) {
    const bucket = bucketOf(m);
    const on = selected.has(m.id);
    const row = h("div", { class: `rrow-item${i === cursor ? " cur" : ""}${on ? " sel" : ""}`, "data-id": m.id });
    const label = `${m.name || t("Tetamu")}`;
    const text = h("div", { class: "rtext" }, h("strong", {}, m.name || t("Tetamu"), h("span", {}, ` · ${typeLabel(m.type)}`)), h("em", {}, m.message || m.captions || (m.prompt ? m.prompt : "")), m.private ? h("span", { class: "approval-note" }, t("Untuk pengantin sahaja")) : h("span", { class: "wk-memory-state" }, t(bucket === "pending" ? "Menunggu" : bucket === "approved" ? "Diluluskan" : "Disembunyikan")));
    let startX = 0, startY = 0, timer = 0, held = false, swiped = false, tracking = false;
    const main = h("button", { type: "button", class: "rowmain", onclick: () => {
      if (held || swiped) { held = swiped = false; return; }
      if (selecting && !m.private) { on ? selected.delete(m.id) : selected.add(m.id); render(); return; }
      openMemorySheet(m, { slug, event, moderate: true, onAction: (info) => { if (info?.to) setLocal([m.id], info.to); else { all = all.filter((item) => item.id !== m.id); listRevision++; lastUndo = null; clearTimeout(undoTimer); undoBar.hidden = true; } render(); load(); if (info?.to) offerUndo(info.label, async () => { await store.setStatus(slug, m.id, info.from); await load(); }); } });
    } }, thumbOf(m), text);
    if (bucket === "pending") {
      main.addEventListener("pointerdown", (e) => {
        startX = e.clientX; startY = e.clientY; held = swiped = false; tracking = true;
        clearTimeout(timer);
        timer = setTimeout(() => { if (!selecting) { held = true; selecting = true; selected.add(m.id); render(); try { navigator.vibrate?.(12); } catch { /* not allowed */ } } }, 450);
      });
      main.addEventListener("pointermove", (e) => {
        if (!tracking || selecting) return;
        const dx = e.clientX - startX, dy = e.clientY - startY;
        if (Math.abs(dx) > 10 || Math.abs(dy) > 10) clearTimeout(timer);
        const a = swipeAction(dx, dy, 24);
        if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy) * 1.6) { row.dataset.swipe = dx > 0 ? "approve" : "reject"; row.style.transform = `translateX(${Math.max(-120, Math.min(120, dx))}px)`; } else if (!a) { delete row.dataset.swipe; row.style.transform = ""; }
      });
      const end = (e) => {
        clearTimeout(timer);
        if (!tracking) return;
        tracking = false;
        const act = e.type === "pointerup" ? swipeAction(e.clientX - startX, e.clientY - startY) : null;
        delete row.dataset.swipe; row.style.transform = "";
        if (act) { swiped = true; leaveRow(row, act === "approve" ? 1 : -1, () => act === "approve" ? approve([m.id]) : takeAway([m.id], false)); }
      };
      main.addEventListener("pointerup", end); main.addEventListener("pointercancel", end); main.addEventListener("pointerleave", end);
      main.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    const btn = (cls, ico, text, key, fn) => h("button", { type: "button", class: `qbtn ${cls}${bucket === "pending" ? "" : " wide"}`, "aria-label": `${text}: ${label}`, onclick: fn }, icon(ico), h("span", { class: "ql" }, text), key ? h("kbd", {}, key) : null);
    const check = h("button", { type: "button", class: `check${on ? " on" : ""}`, role: "checkbox", "aria-checked": String(on), "aria-label": t("Pilih {name}", { name: m.name || t("tetamu") }), onclick: () => { on ? selected.delete(m.id) : selected.add(m.id); selecting = true; render(); } }, on ? icon("check") : null);
    row.append(...(!m.private ? [check] : []), main,
      ...(m.private ? [] : bucket === "pending" && !selecting ? [btn("no", "close", t("Tolak"), "H", () => leaveRow(row, -1, () => takeAway([m.id], false))), btn("yes", "check", t("Luluskan"), "A", () => leaveRow(row, 1, () => approve([m.id])))]
        : bucket === "approved" ? [btn("no", "close", t("Sembunyikan"), "H", () => leaveRow(row, -1, () => takeAway([m.id], true)))]
        : [btn("yes", "check", t("Paparkan semula"), "A", () => leaveRow(row, 1, () => approve([m.id])))]));
    return row;
  }

  // Stack mode (v2): one memory at a time, the oldest first, with the next two peeking out behind. Swipe right to approve, left to hide, or use the
  // buttons or A and H on a keyboard. The memory leaves in the direction it was sent and "Buat asal" brings the last one back.
  function stackView() {
    const q = oldestFirst();
    if (!q.length) { const seal = sealMark({ size: 64 }); seal.sent(); return [h("div", { class: "stk-done" }, seal.el, h("strong", {}, t("Semua sudah disemak")), h("span", {}, `${doneNow.ok} ${t("dihantar ke TV")} · ${doneNow.no} ${t("disembunyi")}`))] }
    let flying = false;
    const decide = (dir, cardEl, m) => {
      if (flying) return; flying = true;
      try { navigator.vibrate?.(10); } catch { /* not allowed */ }
      if (!reducedMotion()) { cardEl.style.transition = "transform 320ms cubic-bezier(.5,0,.9,.5), opacity 320ms"; cardEl.style.transform = `translate(${dir * 520}px, ${dir > 0 ? -60 : 80}px) rotate(${dir * 24}deg)`; cardEl.style.opacity = "0"; }
      setTimeout(() => { if (disposed) return; if (dir > 0) { doneNow.ok++; approve([m.id]); } else { doneNow.no++; takeAway([m.id], false); } }, reducedMotion() ? 0 : 300);
    };
    const els = q.slice(0, 3).map((m, depth) => {
      const top = depth === 0;
      const stamp = (cls, text) => h("span", { class: `stamp ${cls}` }, text);
      const ok = stamp("ok", t("LULUS")); const no = stamp("no", t("SEMBUNYI"));
      const el = h("div", { class: `stk-card${top ? " top" : ""}`, style: `--d:${depth}`, "data-id": m.id }, waitingMedia(m), m.message && m.type !== "message" ? h("p", { class: "wk-stack-caption" }, m.message) : null, ok, no,
        h("div", { class: "who" }, h("b", {}, m.name || t("Tetamu")), h("span", {}, `${hhmm(m.createdAt)} · ${typeLabel(m.type)}`)));
      if (top) {
        let x0 = null; let dx = 0;
        el.addEventListener("pointerdown", (e) => { if (e.target.closest("video, audio, button")) return; x0 = e.clientX; dx = 0; try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
        el.addEventListener("pointermove", (e) => { if (x0 == null || flying) return; dx = e.clientX - x0; el.style.transition = "none"; el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; ok.style.opacity = String(Math.max(0, Math.min(1, dx / 90))); no.style.opacity = String(Math.max(0, Math.min(1, -dx / 90))); });
        const end = () => { if (x0 == null) return; x0 = null; if (dx > 90) decide(1, el, m); else if (dx < -90) decide(-1, el, m); else { el.style.transition = "transform 320ms cubic-bezier(.2,1,.3,1)"; el.style.transform = ""; ok.style.opacity = no.style.opacity = "0"; } };
        el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
        stackTop = { el, m, decide };
      }
      return el;
    }).reverse();
    return [
      h("div", { class: "stk-bar" }, h("span", {}, t("{n} menunggu · terlama dahulu", { n: q.length })), h("button", { type: "button", class: "linkbtn", disabled: !lastUndo, onclick: () => lastUndo?.() }, icon("undo"), t("Buat asal"))),
      h("div", { class: "stk-stage" }, ...els),
      h("p", { class: "stk-hint" }, t("Leret kanan untuk lulus, kiri untuk sembunyi")),
      h("div", { class: "stk-btns" },
        h("button", { type: "button", class: "hv-btn light", onclick: () => stackTop && stackTop.decide(-1, stackTop.el, stackTop.m) }, icon("hide"), t("Sembunyi")),
        h("button", { type: "button", class: "hv-btn", onclick: () => stackTop && stackTop.decide(1, stackTop.el, stackTop.m) }, icon("check"), t("Lulus")))
    ];
  }
  let stackTop = null;

  function moderationHelp() {
    return h("p", { class: "approval-moderation-help" }, t("Luluskan membenarkan kenangan awam dilihat di dinding. Tolak atau Sembunyikan menyimpannya untuk pengantin dan boleh diluluskan semula. Padam membuang kenangan serta failnya dan tidak boleh dibuat asal. Kiriman peribadi kekal peribadi."));
  }
  function review() {
    const seg = h("div", { class: "seg" },
      h("button", { class: pendView === "pending" ? "on" : "", onclick: () => { pendView = "pending"; cursor = -1; render(); } }, t("Menunggu · {n}", { n: pending().length })),
      h("button", { class: pendView === "approved" ? "on" : "", onclick: () => { pendView = "approved"; selecting = false; selected = new Set(); cursor = -1; render(); } }, t("Diluluskan · {n}", { n: approved().length })),
      h("button", { class: pendView === "hidden" ? "on" : "", onclick: () => { pendView = "hidden"; selecting = false; selected = new Set(); cursor = -1; render(); } }, t("Disembunyikan · {n}", { n: hidden().length })),
      h("button", { class: pendView === "private" ? "on" : "", onclick: () => { pendView = "private"; selecting = false; selected = new Set(); cursor = -1; render(); } }, t("Peribadi · {n}", { n: privateMemories().length })));
    const stackToggle = pendView === "pending" ? h("button", { type: "button", class: `linkbtn stk-toggle${stackMode ? " on" : ""}`, "aria-pressed": String(stackMode), onclick: () => { stackMode = !stackMode; selecting = false; try { sessionStorage.setItem(`kenang-stack-${slug}`, stackMode ? "1" : "0"); } catch { /* private mode */ } render(); } }, icon("swipe"), t("Mod tindanan")) : null;
    if (stackMode && pendView === "pending" && pending().length) return [pageIntro(t("Semakan"), t("Semak kiriman awam sebelum dipaparkan. Kiriman peribadi kekal untuk anda sahaja.")), seg, moderationHelp(), stackToggle, ...stackView()];
    const list = currentList();
    const empty = pendView === "pending" ? t("Tiada kenangan menunggu kelulusan. Anda boleh melihat yang telah diluluskan atau menyemak tetapan paparan.")
      : pendView === "approved" ? t("Belum ada kenangan yang diluluskan.") : pendView === "private" ? t("Belum ada kiriman peribadi. Kiriman ini hanya untuk pengantin dan tidak masuk dinding awam.") : t("Tiada kenangan yang disembunyikan atau ditolak.");
    const head = pendView !== "private" && list.length
      ? h("div", { class: "selrow" },
          h("span", {}, selecting ? t("{n} dipilih daripada {total}", { n: selected.size, total: list.length }) : pendView === "pending" ? t("{n} menunggu · terlama dahulu", { n: list.length }) : t("{n} kenangan dalam senarai ini", { n: list.length })),
          selecting
            ? h("span", { class: "selacts" }, h("button", { class: "linkbtn", onclick: () => { selected = toggleAll(selected, list.map((m) => m.id)); render(); } }, selected.size === list.length ? t("Nyahpilih semua") : t("Pilih semua")), h("button", { class: "linkbtn", onclick: () => { selecting = false; selected = new Set(); render(); } }, t("Selesai")))
            : (pendView === "pending" && list.length > 1 ? h("button", { class: "linkbtn", onclick: async () => {
                const ids = list.map((m) => m.id); // the count is fixed when the box opens: only these are approved
                if (await confirmDialog({ title: t("Luluskan {n} kenangan?", { n: ids.length }), text: t("Kiriman awam terpilih akan muncul di dinding. Anda boleh membuat asal selama enam saat."), confirmLabel: t("Luluskan {n}", { n: ids.length }) })) approve(ids);
              } }, t("Luluskan semua ({n})", { n: list.length })) : null))
      : null;
    const tip = pendView === "pending" && list.length && !selecting ? h("p", { class: "muted pad20 qtip" }, t("Leret ke kanan untuk meluluskan, ke kiri untuk menolak. Tahan untuk memilih beberapa. Papan kekunci: J K untuk bergerak, A luluskan, H tolak, X pilih, Z buat asal.")) : null;
    return [pageIntro(t("Semakan"), t("Semak kiriman awam sebelum dipaparkan. Kiriman peribadi kekal untuk anda sahaja.")), seg, moderationHelp(), stackToggle, head, tip, h("div", { class: "rowlist" }, list.length ? list.map(queueRow) : [h("div", { class: "review-empty" }, h("p", { class: "muted emptyp" }, empty), pendView === "pending" ? h("button", { type: "button", class: "btn light slim", onclick: () => { tab = "tetapan"; render(); } }, t("Tetapan paparan kenangan")) : null)])];
  }
  function reviewBar() {
    const n = selected.size;
    return h("div", { class: "actionbar" },
      pendView !== "hidden" ? h("button", { class: "btn light", disabled: !n, onclick: () => takeAway([...selected], pendView === "approved") }, t(pendView === "approved" ? "Sembunyikan" : "Tolak")) : null,
      pendView !== "approved" ? h("button", { class: "btn ok", disabled: !n, onclick: () => approve([...selected]) }, n ? t("Luluskan {n}", { n }) : t("Luluskan")) : null,
      n ? null : h("p", { class: "muted center actionhint" }, t("Ketik kenangan yang mahu dipilih.")));
  }

  // keyboard on a laptop: J and K move down and up the list, A approves, H takes away, X chooses, Z undoes
  const onKey = (e) => {
    if (tab !== "semakan" || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable) return;
    if (document.querySelector(".confirm-scrim, .sheet-scrim, [role=dialog]")) return;
    const k = e.key.toLowerCase();
    if (stackMode && pendView === "pending" && stackTop) { if (k === "a") stackTop.decide(1, stackTop.el, stackTop.m); else if (k === "h") stackTop.decide(-1, stackTop.el, stackTop.m); else if (k === "z" && lastUndo) lastUndo(); else return; e.preventDefault(); return; }
    const list = currentList();
    const cur = list[cursor];
    if (k === "j" || k === "k") { cursor = moveCursor(cursor, list.length, k); render(); document.querySelector(".rrow-item.cur")?.scrollIntoView({ block: "nearest" }); }
    else if (pendView !== "private" && k === "a" && (selecting && selected.size ? true : cur)) { const ids = selecting && selected.size ? [...selected] : [cur.id]; if (bucketOf(list[0]) !== "approved") approve(ids); }
    else if (pendView !== "private" && k === "h" && (selecting && selected.size ? true : cur)) { const ids = selecting && selected.size ? [...selected] : [cur.id]; takeAway(ids, pendView === "approved"); }
    else if (k === "x" && cur && pendView !== "private") { selecting = true; selected.has(cur.id) ? selected.delete(cur.id) : selected.add(cur.id); render(); }
    else if (k === "z" && lastUndo) lastUndo();
    else return;
    e.preventDefault();
  };
  document.addEventListener("keydown", onKey);
  mount(() => { updateApproval = null; player?.pause(); document.removeEventListener("keydown", onKey); clearTimeout(undoTimer); });

  /* ---------- Kuiz: visual editor ---------- */
  // the guest config has the questions without their answers, so the editor waits for the couple's own copy (with them) first
  let ownerQuiz = typeof store.loadOwnerSettings === "function" && slug !== "demo" ? "load" : "ready";
  function quizEditor() {
    if (ownerQuiz === "load") {
      ownerQuiz = "loading";
      Promise.resolve(store.loadOwnerSettings(slug)).then(() => { ownerQuiz = "ready"; }, (e) => { console.error(e); ownerQuiz = "failed"; }).finally(() => { if (!disposed && tab === "kuiz") render(); });
    }
    if (ownerQuiz === "loading") return [pageIntro(t("Kuiz"), ""), h("p", { class: "muted pad20", role: "status" }, t("Memuatkan…"))];
    if (ownerQuiz === "failed") return [pageIntro(t("Kuiz"), ""), h("p", { class: "err pad20", role: "alert" }, t("Kuiz tidak dapat dimuatkan. Semak sambungan dan cuba lagi.")),
      h("button", { class: "btn light", onclick: () => { ownerQuiz = "load"; render(); } }, t("Cuba lagi"))];
    if (!quizDraft) quizDraft = structuredClone(quizFor(event, settings()));
    const qs = quizDraft;
    const blank = () => ({ q: "", options: ["", ""], answer: 0, note: "" });
    const note = h("p", { class: "muted pad20" }, qs.length ? t("{n} soalan.", { n: qs.length }) : t("Belum ada soalan. Butang \"Teka Pengantin\" tidak muncul untuk tetamu selagi tiada soalan."));
    const cards = qs.map((q, qi) => {
      if (qi !== quizOpen) {
        return h("button", { class: "qcard closed", onclick: () => { quizOpen = qi; render(); } },
          h("div", {}, h("p", { class: "eyebrow" }, t("Soalan {n}", { n: qi + 1 })), h("strong", { class: "serif" }, q.q || t("Soalan baharu"))), h("span", {}, t("{n} pilihan", { n: q.options.length })));
      }
      const qInput = h("input", { type: "text", maxlength: 140, value: q.q, placeholder: t("Tulis soalan anda"), "aria-label": t("Soalan {n}", { n: qi + 1 }), class: "qin", oninput: (e) => { q.q = e.target.value; } });
      const noteInput = h("input", { type: "text", maxlength: 160, value: q.note || "", placeholder: t("Catatan selepas jawab (pilihan)"), "aria-label": t("Catatan"), class: "oin", oninput: (e) => { q.note = e.target.value; } });
      return h("section", { class: "qcard open" },
        h("div", { class: "qtop" }, h("p", { class: "eyebrow" }, t("Soalan {n}", { n: qi + 1 })), h("button", { class: "linkbtn bad", onclick: () => { qs.splice(qi, 1); quizOpen = Math.max(0, Math.min(quizOpen, qs.length - 1)); render(); } }, t("Padam"))),
        qInput,
        ...q.options.map((o, oi) => h("div", { class: "oprow" },
          h("button", { class: `radio${q.answer === oi ? " on" : ""}`, role: "radio", "aria-checked": String(q.answer === oi), "aria-label": t("Jawapan betul: pilihan {n}", { n: oi + 1 }), onclick: () => { q.answer = oi; render(); } }, q.answer === oi ? icon("check") : null),
          h("input", { type: "text", maxlength: 60, value: o, class: "oin", placeholder: t("Pilihan {n}", { n: oi + 1 }), "aria-label": t("Pilihan {n}", { n: oi + 1 }), oninput: (e) => { q.options[oi] = e.target.value; } }),
          q.options.length > 2 ? h("button", { class: "linkbtn bad", "aria-label": t("Buang pilihan"), onclick: () => { q.options.splice(oi, 1); if (q.answer >= q.options.length) q.answer = 0; else if (q.answer > oi) q.answer -= 1; render(); } }, icon("close")) : null)),
        q.options.length < 4 ? h("button", { class: "linkbtn pl", onclick: () => { q.options.push(""); render(); } }, t("+ Tambah pilihan")) : null,
        noteInput);
    });
    return [
      pageIntro(t("Kuiz"), t("Pilihan. Tetamu meneka jawapan tentang anda berdua. Soalan anda tidak diterjemahkan apabila bahasa antara muka berubah.")),
      h("p", { class: "wk-dash-notice", role: "status" }, quizStatus || t("Tekan Simpan kuiz untuk menerbitkan perubahan. Medan ini tidak disimpan automatik.")),
      h("p", { class: "muted pad20" }, t("Tetamu teka jawapan tentang anda berdua. Ketik bulatan untuk tandakan jawapan betul.")),
      h("fieldset", { class: "qlist", disabled: quizBusy }, ...cards,
        qs.length < 10 ? h("button", { class: "btn light dashed", onclick: () => { qs.push(blank()); quizOpen = qs.length - 1; render(); } }, t("+ Tambah soalan")) : null,
        h("button", { class: "btn primary", disabled: quizBusy, onclick: async () => {
          if (quizBusy) return; quizBusy = true; quizStatus = t("Menyimpan…"); render();
          const clean = qs.map((q) => ({ q: q.q.trim(), options: q.options.map((o) => o.trim()), answer: q.answer, note: (q.note || "").trim() }))
            .filter((q) => q.q && q.options.filter(Boolean).length >= 2 && q.options[q.answer]);
          const fixed = clean.map((q) => { const keep = q.options.map((o, i) => [o, i]).filter(([o]) => o); return { q: q.q, options: keep.map(([o]) => o), answer: keep.findIndex(([, i]) => i === q.answer), ...(q.note ? { note: q.note } : {}) }; });
          try { await autosave.enqueue(() => store.setSettings(slug, { quiz: fixed })); } catch (e) { console.error(e); quizBusy = false; quizStatus = t("Kuiz belum disimpan. Draf anda dikekalkan. Cuba lagi."); render(); return; }
          quizBusy = false; quizStatus = t("Kuiz disimpan");
          quizDraft = structuredClone(fixed); quizOpen = 0;
          toast(fixed.length ? t("Kuiz disimpan") : t("Tiada soalan sah. Tetamu tidak akan nampak kuiz."));
          render();
        } }, t("Simpan kuiz"))),
      note];
  }

  /* ---------- Muat turun: zip, highlight reel, voice notes ---------- */
  function downloads() {
    // Existing owner exports include approved private memories too; public counters do not.
    const ok = received();
    return [pageIntro(t("Muat turun"), t("Simpan kenangan yang diterima. Eksport merangkumi kiriman diluluskan, termasuk kiriman peribadi untuk anda. Kiriman menunggu dan tersembunyi tidak disertakan.")),
      h("p", { class: "wk-dash-notice" }, removalLine() || t("Muat turun sebelum tempoh akses tamat. Pembersihan berjadual memadam kandungan pelayan selepas itu.")),
      zipPanel(ok),h("p",{class:"wk-dash-notice"},t("ZIP menyimpan fail asal dan teks kapsyen. Kad PNG dengan kapsyen penuh tersedia dalam butiran Semakan untuk gambar siap bingkai, jalur dan ucapan. Video kekal fail asal; eksport bingkai video tidak tersedia.")), reelPanel(ok), voicePanel(ok), section(t("Cetak dan kongsi"),
        tool("book", t("Album kenangan"), () => go(eventToolPath(slug, "keepsake", tab))), tool("chart", t("Laporan kenangan"), () => go(eventToolPath(slug, "report", tab))))];
  }
  function zipPanel(ok) {
    if (!feature(event, "zip")) return section(t("Muat turun semua"), h("p", { class: "muted" }, t("Satu ZIP berisi semua gambar, video, nota suara dan ucapan (setiap ucapan juga sebagai kad gambar) tersedia dalam pakej berbayar. Dalam pakej percuma, muat turun gambar satu demi satu dalam tab Semakan.")));
    const status = h("p", { class: "muted" }, ok.length ? t("{n} kenangan diluluskan akan dimasukkan.", { n: ok.length }) : t("Belum ada kenangan yang diluluskan."));
    const btn = h("button", { class: "btn primary slim", disabled: !ok.length, onclick: async () => {
      btn.disabled = true;
      try {
        const { blob, counts } = await buildKeepsakeZip({ event, memories: all, onProgress: (i, n) => (status.textContent = t("Menyediakan ZIP… {i}/{n}", { i, n })) });
        saveBlob(blob, `kenangan-${slug}.zip`);
        status.textContent = t("Siap: {gambar} gambar, {video} video, {suara} nota suara, {ucapan} ucapan ({kad} kad) · {mb} MB.", { ...counts, mb: (blob.size / 1048576).toFixed(1) });
      } catch (err) { console.error(err); status.textContent = t("ZIP tidak dapat disediakan. Cuba lagi."); }
      btn.disabled = false;
    } }, icon("download"), t("Muat turun semua (ZIP)"));
    return section(t("Muat turun semua"), status, btn);
  }
  let reelBusy = false;
  function reelPanel(ok) {
    if (!feature(event, "reel")) return section(t("Video sorotan"), h("p", { class: "muted" }, t("Satu video yang menggabungkan semua video dan boomerang tetamu tersedia dalam pakej berbayar.")));
    const clips = ok.filter((m) => (m.type === "video" || m.type === "boomerang") && m.mediaUrl).sort((a, b) => a.createdAt - b.createdAt);
    const photos = ok.filter((m) => (m.type === "photo" || m.type === "strip") && m.source !== "couple" && m.mediaUrl).sort((a, b) => a.createdAt - b.createdAt);
    const status = h("p", { class: "muted" }, clips.length ? t("{n} video dan boomerang akan digabungkan, mengikut masa.", { n: clips.length }) : t("Belum ada video atau boomerang yang diluluskan."));
    const result = h("div", { class: "reel-result" });
    const withPhotos = h("input", { type: "checkbox" });
    const length = h("select", {}, [["60", t("Maksimum 1 minit")], ["120", t("Maksimum 2 minit")], ["180", t("Maksimum 3 minit")], ["300", t("Maksimum 5 minit")]].map(([v, label]) => h("option", { value: v }, label)));
    length.value = "120";
    let abort = null;
    const btn = h("button", { class: "btn primary slim", disabled: !clips.length, onclick: async () => {
      if (abort) { abort.abort(); return; }
      abort = new AbortController(); reelBusy = true;
      btn.replaceChildren(t("Batal")); result.replaceChildren();
      try {
        const { blob, seconds, used, ext } = await buildReel({ event, clips, photos: withPhotos.checked ? photos : [], maxSeconds: Number(length.value), signal: abort.signal,
          onProgress: ({ i, n, at, total }) => (status.textContent = t("Merakam klip {i}/{n} · {at} / {total}. Jangan tutup tab ini.", { i, n, at: clock(at), total: clock(total) })) });
        saveBlob(blob, `sorotan-${slug}.${ext}`);
        status.textContent = t("Siap: {time} · {used} klip · {mb} MB", { time: clock(seconds), used, mb: (blob.size / 1048576).toFixed(1) }) + (ext === "webm" ? t(" · format WebM (tidak dimainkan oleh iPhone lama)") : "");
        result.replaceChildren(h("video", { class: "clip", src: URL.createObjectURL(blob), controls: true, playsinline: true }));
      } catch (err) {
        status.textContent = err?.name === "AbortError" ? t("Dibatalkan.") : t("Video sorotan tidak dapat disediakan pada pelayar ini. Cuba Chrome di komputer.");
        if (err?.name !== "AbortError") console.error(err);
      }
      abort = null; reelBusy = false;
      btn.replaceChildren(icon("play"), t("Sediakan video sorotan"));
    } }, icon("play"), t("Sediakan video sorotan"));
    return section(t("Video sorotan"),
      h("p", { class: "muted" }, t("Gabungan video dan boomerang tetamu dalam satu video menegak, dengan kad tajuk dan nama tetamu. Ia dirakam di pelayar ini mengikut masa sebenar (video 2 minit mengambil 2 minit), jadi biarkan tab ini terbuka.")),
      h("label", { class: "field flat" }, t("Panjang"), length),
      h("label", { class: "consent slim" }, withPhotos, h("span", {}, t("Sertakan gambar tetamu ({n}, 3 saat setiap satu)", { n: photos.length }))),
      status, btn, result);
  }
  function voicePanel(ok) {
    const voices = ok.filter((m) => m.type === "voice");
    const mergeStatus = h("div", { class: "merge-status" });
    const playAll = () => {
      player?.pause();
      let i = 0;
      const next = () => {
        if (i >= voices.length) return;
        player = new Audio(voices[i].mediaUrl);
        toast(t("Memainkan: {name}", { name: voices[i].name || t("Tetamu") }));
        i += 1; player.onended = next; player.play().catch(() => toast(t("Tekan sekali lagi untuk main")));
      };
      next();
    };
    const mergeBtn = feature(event, "zip") ? h("button", { class: "btn primary slim", onclick: async (e) => {
      const btn = e.currentTarget; btn.disabled = true;
      mergeStatus.replaceChildren(h("p", { class: "muted" }, t("Menggabungkan…")));
      try {
        const ordered = [...voices].sort((a, b) => a.createdAt - b.createdAt);
        const { blob, chapters, seconds, skipped } = await mergeVoiceNotes(ordered, { onProgress: (i, n) => (mergeStatus.firstChild.textContent = t("Menggabungkan nota suara… {i}/{n}", { i, n })) });
        saveBlob(blob, `nota-suara-${slug}.mp3`);
        mergeStatus.replaceChildren(h("p", { class: "muted" }, t("Siap: {time} · {mb} MB", { time: clock(seconds), mb: (blob.size / 1048576).toFixed(1) }) + (skipped ? t(" · {n} nota tidak dapat dibaca", { n: skipped }) : "")),
          h("ul", { class: "plain" }, chapters.map((c) => h("li", {}, `${clock(c.start)}  ${c.name}`))));
      } catch (err) { console.error(err); mergeStatus.replaceChildren(h("p", { class: "muted" }, t("Tidak dapat menggabungkan nota suara pada pelayar ini."))); }
      btn.disabled = false;
    } }, icon("download"), t("Gabung jadi satu fail (MP3)")) : null;
    return section(t("Nota suara"), voices.length ? h("div", {},
      h("div", { class: "btnrow" }, h("button", { class: "btn light slim", onclick: playAll }, icon("play"), t("Mainkan semua ({n})", { n: voices.length })), mergeBtn),
      mergeStatus,
      h("ul", { class: "plain" }, voices.map((m) => h("li", {}, m.name || t("Tetamu"), " ", h("a", { class: "link", href: m.mediaUrl, download: `suara-${(m.name || "tetamu").replace(/\W+/g, "-")}.webm` }, t("Muat turun"))))))
      : h("p", { class: "muted" }, t("Belum ada nota suara yang diluluskan.")));
  }

  /* ---------- Tetapan: purpose first, then the controls ---------- */
  function updateSettingsSummary(id, text, state) {
    const summary = settingsGroups.get(id);
    if (!summary) return;
    summary.replaceChildren(text);
    const index = settingsIndex.get(id); if (index) index.textContent = text;
    if (state?.dirty) summary.append(h("span", { class: "settings-unsaved" }, state.phase === "saving" ? t("Menyimpan…") : t("Perubahan belum disahkan")));
  }
  const settingFacts = id => ({
    submissions: [t("Kiriman baharu sahaja. Kenangan menunggu tidak diluluskan secara automatik."), t("Tetamu, galeri dan skrin majlis."), t("Disimpan serta-merta. Menutup muat naik meminta pengesahan.")],
    privacy: [t("Penerangan sahaja; tiada tetapan diubah."), t("Pengantin dan sesiapa yang mempunyai akses ke majlis."), t("Tiada apa untuk disimpan.")],
    frames: [t("Bingkai untuk kiriman baharu. Bingkai pertama ialah pilihan awal."), t("Kamera tetamu. Muat semula kamera yang sudah dibuka."), t("Susunan dan pilihan disimpan automatik. PNG disimpan selepas muat naik.")],
    thanks: [t("Mesej tambahan selepas kiriman diterima; status kiriman tidak berubah."), t("Penghantar selepas resit diterima."), t("Disimpan automatik selepas anda berhenti menaip.")],
    screen: [t("Susun atur, tempo dan muzik paparan automatik."), t("TV atau projektor sahaja. Galeri tetamu kekal manual."), t("Disimpan automatik. Muat semula skrin yang sudah dibuka.")],
    "couple-photos": [t("Gambar terus diluluskan untuk dinding awam dan menggunakan ruang pakej."), t("Semua tetamu dan skrin majlis."), t("Diterbitkan selepas muat naik berjaya. Buang melalui Semakan.")]
  })[id];
  function settingsGroup(id, title, description, current, ...content) {
    const state = h("span", { class: "settings-current" }, current); settingsGroups.set(id, state);
    const facts = settingFacts(id);
    const group = h("details", { class: "settings-section", id: `settings-${id}`, open: matchMedia("(min-width: 1024px)").matches || location.hash === `#settings-${id}` || (id === "submissions" && location.hash === "#approval-settings") },
      h("summary", {}, h("span", { class: "settings-heading" }, h("h2", {}, title), h("span", { class: "muted" }, description)), state),
      h("div", { class: "settings-content" }, h("dl", { class: "wk-setting-facts" }, ...[t("Apa yang berubah"), t("Siapa terkesan"), t("Cara simpan")].map((label, i) => h("div", {}, h("dt", {}, label), h("dd", {}, facts[i])))), ...content));
    group.addEventListener("toggle", () => {
      if (matchMedia("(min-width: 1024px)").matches || !group.open) return;
      settingsView?.querySelectorAll(".settings-section[open]").forEach(other => { if (other !== group) other.open = false; });
    });
    return group;
  }
  function settingSave({ key }) {
    const model = autosave.field(key);
    const status = h("p", { class: "settings-save-status", role: "status", "aria-live": "polite" });
    const saved = h("p", { class: "settings-saved-value" });
    const retry = h("button", { type: "button", class: "btn light slim", onclick: () => model.retry() }, t("Cuba simpan semula"));
    const text = value => key === "frames" ? value.map(id => t(FRAME_NAMES[id])).join(", ") : key === "wall" ? `${t(WALL_LAYOUTS.find(([id]) => id === value.layout)[1])} · ${t("{n} saat", { n: value.seconds })}` : value || t("Tanpa mesej tambahan");
    function refresh(state) {
      status.dataset.state = state.phase;
      status.textContent = state.phase === "saving" ? t("Menyimpan… Tetapan baharu belum disahkan.") : state.phase === "dirty" ? t("Menunggu simpanan automatik…")
        : state.phase === "invalid" ? t("Betulkan medan yang ditanda sebelum simpanan automatik.")
        : state.phase === "error" ? t("Simpanan belum disahkan. Pilihan anda dikekalkan; cuba simpan semula.")
        : state.phase === "saved" ? t("Disimpan") : t("Disimpan secara automatik selepas perubahan. Tiada perubahan semasa membuka halaman.");
      saved.textContent = t("Masih digunakan: {value}", { value: text(state.saved) }); saved.hidden = !state.dirty && state.phase !== "error";
      retry.hidden = state.phase !== "error"; retry.disabled = state.pending;
    }
    refresh(model.state);
    return { model, node: h("div", { class: "settings-save" }, status, saved, retry), bind: fn => {
      const update = state => { refresh(state); fn(state); }; settingBindings.set(key, update); update(model.state);
    } };
  }

  /* The venue screen is automatic; these settings never change manual guest browsing. */
  function wallSection() {
    const initial = autosave.field("wall").state.draft;
    const editor = settingSave({ key: "wall" });
    const editWall = (patch, options = {}) => {
      const next = { ...editor.model.state.draft, ...patch };
      editor.model.edit(next, { ...options, valid: true /* background music was removed: a saved link is kept but never checked or played */ });
    };
    const controls = h("fieldset", { class: "settings-controls" });
    const radios = WALL_LAYOUTS.map(([id, title, sub]) => {
      const input = h("input", { type: "radio", name: `screen-layout-${slug}`, value: id, onchange: () => editWall({ layout: id }) });
      return { id, input, node: h("label", { class: "settings-layout" }, h("span", { class: `settings-layout-sketch ${id}`, "aria-hidden": "true" }, h("i"), h("i"), h("i")),
        h("span", { class: "settings-layout-title" }, input, h("strong", {}, t(title))), h("span", { class: "muted" }, t(sub))) };
    });
    const seconds = h("select", { id: `screen-seconds-${slug}`, onchange: () => editWall({ seconds: Number(seconds.value) }) },
      ...WALL_SECONDS.map(n => h("option", { value: n }, t("{n} saat", { n }))));
    const toggles = [];
    const toggle = (key, label, hint) => {
      const input = h("input", { type: "checkbox", onchange: () => editWall({ [key]: input.checked }) });
      toggles.push({ key, input });
      return h("label", { class: "settings-toggle" }, input, h("span", {}, h("strong", {}, label), h("span", { class: "muted" }, hint)));
    };
    controls.append(
      h("legend", {}, t("Susun atur pada TV atau projektor")), h("div", { class: "settings-layouts" }, ...radios.map(r => r.node)),
      h("label", { class: "field flat settings-timing" }, t("Masa antara pertukaran kenangan"), seconds, h("span", { class: "muted" }, t("Tempoh asas pertukaran automatik pada skrin majlis. Tetamu masih boleh melayari galeri secara manual."))),
      h("div", { class: "settings-toggles" },
        toggle("showWishes", t("Papar ucapan bertulis"), t("Sertakan kiriman teks dalam giliran paparan.")),
        toggle("showQr", t("Papar kod QR di bucu"), t("Tetamu boleh mengimbas skrin untuk menghantar kenangan.")),
        toggle("showTicker", t("Papar baris \"siapa baru menambah\""), t("Tunjukkan nama penghantar kenangan terkini di bahagian bawah skrin."))));
    editor.bind(state => {
      controls.disabled = false;
      radios.forEach(r => { r.input.checked = r.id === state.draft.layout; r.node.classList.toggle("on", r.input.checked); });
      seconds.value = state.draft.seconds; toggles.forEach(({ key, input }) => { input.checked = state.draft[key]; });
      const wall = state.saved;
      updateSettingsSummary("screen", `${t(WALL_LAYOUTS.find(([id]) => id === wall.layout)[1])} · ${t("{n} saat", { n: wall.seconds })}`, state);
    });
    const url = `${location.origin}/${slug}/slideshow`;
    return h("div", { class: "settings-screen" },
      h("p", { class: "settings-explainer" }, t("Skrin majlis memainkan kenangan secara automatik. Galeri tetamu kekal manual, dengan kapsyen, reaksi dan komen.")),
      controls, editor.node,
      h("div", { class: "settings-preview-link" }, h("a", { class: "btn light slim", href: screenPreviewPath(slug, "tetapan"), target: "_blank", rel: "noopener" }, icon("expand"), t("Pratonton skrin majlis")),
        h("button", { type: "button", class: "linkbtn", onclick: async () => { try { await navigator.clipboard.writeText(url); toast(t("Pautan disalin")); } catch { toast(t("Tidak dapat menyalin pautan.")); } } }, t("Salin pautan"))),
      h("p", { class: "muted" }, t("Tunggu status Disimpan, kemudian muat semula skrin yang sudah dibuka. Pratonton dibuka dalam tab baharu; tekan Mula pada TV atau projektor.")));
  }

  /* ---------- camera frames: which ones guests can use, and in what order ---------- */
  // Each frame is drawn on a stand-in photo so the couple sees it before any guest has sent one. The first enabled frame is where a guest starts.
  const frameSamples = new Map(), frameRequests = new Map();
  function framesSection() {
    const cap = event.framesCap ?? null;
    let frameDraft = autosave.field("frames").state.draft;
    const body = h("div", { class: "settings-frames" });
    const editor = settingSave({ key: "frames" });
    const queueFrames = () => editor.model.edit(frameDraft);
    const singles = () => frameDraft.filter((f) => !isStripFrame(f));
    const move = (id, by) => {
      const i = frameDraft.indexOf(id), j = i + by;
      if (j < 0 || j >= frameDraft.length) return;
      [frameDraft[i], frameDraft[j]] = [frameDraft[j], frameDraft[i]];
      draw(); queueFrames();
    };
    const thumb = (id) => {
      const img = h("img", { class: "frame-thumb", alt: "", width: 120, loading: "lazy" });
      const url = frameSamples.get(id);
      if (url) img.src = url;
      else {
        const version = id === "custom" ? event.frameOverlayUrl : id, key = `${id}:${version}`;
        if (!frameRequests.has(key)) frameRequests.set(key, (id === "custom" && !version ? frameGuide() : frameSample(id, event)).then(blob => {
          if (disposed || (id === "custom" && version !== event.frameOverlayUrl)) return null;
          const u = URL.createObjectURL(blob); frameSamples.set(id, u); return u;
        }).catch(e => { frameRequests.delete(key); console.error("frame sample", e); return null; }));
        frameRequests.get(key).then(url => { if (url) img.src = url; });
      }
      return img;
    };
    // The couple's own frame: a transparent PNG (1000 x 1250) designed elsewhere, e.g. in Canva. Uploading saves it straight away.
    let overlayBusy = false;
    const overlayMsg = h("span", { class: "err", role: "alert" });
    const overlayFile = h("input", { type: "file", accept: "image/png", hidden: true });
    const sizeOk = (file) => new Promise((resolve) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img.width >= 600 && img.width <= 2500 && Math.abs(img.width / img.height - 0.8) <= 0.02); };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(false); };
      img.src = url;
    });
    overlayFile.addEventListener("change", async () => {
      const file = overlayFile.files[0]; overlayFile.value = "";
      if (!file || overlayBusy) return;
      overlayMsg.textContent = "";
      if (!(await sizeOk(file))) { overlayMsg.textContent = t("Saiz mesti nisbah 4:5, lebar 600 hingga 2500 piksel (cth. 1000 × 1250)."); return; }
      try {
        overlayBusy = true; draw(); overlayMsg.textContent = t("Memuat naik…");
        const updated = await autosave.enqueue(() => store.setFrameOverlay(slug, file));
        event.frameOverlayUrl = updated.frameOverlayUrl; if (frameSamples.has("custom")) URL.revokeObjectURL(frameSamples.get("custom")); frameSamples.delete("custom"); overlayMsg.textContent = "";
        toast(t("Bingkai dimuat naik")); draw();
      } catch (e) {
        console.error(e);
        overlayMsg.textContent = ({ needs_transparency: t("PNG ini tiada bahagian lutsinar. Bahagian tengah mesti lutsinar supaya gambar tetamu kelihatan."), bad_dimensions: t("Saiz mesti nisbah 4:5, lebar 600 hingga 2500 piksel (cth. 1000 × 1250)."), too_large: t("Fail terlalu besar (maksimum 1.5 MB)."), unsupported_media: t("Gunakan fail PNG.") })[e.code] || t("Tidak dapat memuat naik. Cuba lagi.");
      } finally { overlayBusy = false; draw(); }
    });
    const overlayControls = () => h("div", { class: "overlay-ctl" },
      h("span", { class: "muted" }, event.frameOverlayUrl ? t("Bingkai anda dimuat naik.") : t("Muat naik PNG lutsinar 1000 × 1250 piksel (nisbah 4:5), maksimum 1.5 MB. Bahagian tengah mesti lutsinar.")),
      h("div", { class: "btnrow" },
        h("button", { class: "btn light slim", disabled: overlayBusy, onclick: () => overlayFile.click() }, event.frameOverlayUrl ? t("Tukar PNG") : t("Muat naik PNG")),
        event.frameOverlayUrl ? h("button", { class: "btn light slim danger", disabled: overlayBusy, onclick: async () => {
          if (overlayBusy) return; overlayBusy = true; draw();
          try {
            await autosave.flush();
            const desired = autosave.field("frames").state.draft.filter(id => id !== "custom");
            const fresh = await autosave.enqueue(() => store.removeFrameOverlay(slug));
            event.frameOverlayUrl = fresh?.frameOverlayUrl || null; event.frameIds = fresh?.frameIds || autosave.field("frames").state.saved.filter(id => id !== "custom");
            frameDraft = effectiveFrames(event.frameIds, null); editor.model.replace(frameDraft);
            if (desired.some(id => !isStripFrame(id)) && JSON.stringify(desired) !== JSON.stringify(frameDraft)) editor.model.edit(desired);
            if (frameSamples.has("custom")) URL.revokeObjectURL(frameSamples.get("custom")); frameSamples.delete("custom");
            toast(t("Bingkai dibuang")); draw();
          } catch (e) { console.error(e); overlayMsg.textContent = t("Tidak dapat membuang. Cuba lagi."); } finally { overlayBusy = false; draw(); }
        } }, t("Buang")) : null,
        h("button", { class: "btn light slim", onclick: async () => { const blob = await frameGuide(); const a = h("a", { href: URL.createObjectURL(blob), download: "panduan-bingkai.png" }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } }, t("Muat turun panduan"))),
      overlayFile, overlayMsg);
    const card = (id) => {
      const on = frameDraft.includes(id);
      const atCap = cap !== null && frameDraft.length >= cap;
      const lastSingle = on && !isStripFrame(id) && singles().length === 1;
      const noOverlay = id === "custom" && !event.frameOverlayUrl;
      const toggle = h("button", { type: "button", "data-frame-action": "toggle", class: `btn slim ${on ? "light" : "primary"}`, disabled: on ? lastSingle : (atCap || noOverlay), onclick: () => {
        frameDraft = on ? frameDraft.filter((f) => f !== id) : [...frameDraft, id];
        draw(); queueFrames();
      } }, on ? t("Berhenti guna") : t("Guna"));
      const pos = frameDraft.indexOf(id);
      return h("article", { class: `frame-card${on ? " on" : ""}`, "data-frame": id },
        thumb(id),
        h("div", { class: "frame-info" },
          h("strong", {}, t(FRAME_NAMES[id]), pos === 0 ? h("span", { class: "frame-first" }, t("Utama")) : null),
          LEGACY_STRIP_IDS.includes(id) ? h("small", { class: "muted" }, t("Kertas lama · pilihan tersimpan dikekalkan")) : null,
          h("span", { class: "muted" }, t(FRAME_BLURBS[id])),
          null),
        h("div", { class: "btnrow" }, toggle));
    };
    const available = h("details", { class: "settings-help settings-frame-library" }, h("summary", {}, t("Lihat semua {n} rekaan jalur", { n: DESIGNED_STRIP_IDS.length })), h("div", { class: "frame-grid" }));
    const adopt = h("button", { type: "button", class: "btn light", onclick: () => {
      const before = [...frameDraft];
      let chosen = [...STARTER_STRIP_IDS];
      const list = h("div", { class: "frame-grid" });
      const proposal = h("ol");
      const note = h("p", { role: "status" });
      const apply = h("button", { type: "button", class: "btn primary", onclick: () => {
        if (disposed || JSON.stringify(before) !== JSON.stringify(frameDraft) || editor.model.state.pending) {
          note.textContent = t("Pilihan berubah. Tutup dan buka semula cadangan ini."); return;
        }
        const next = proposeStripAdoption(before, chosen);
        if (cap !== null && next.length > cap) { note.textContent = t("Pilihan melebihi had bingkai majlis ini."); return; }
        if (!next.some(id => !isStripFrame(id))) return;
        frameDraft = next; draw(); queueFrames(); dialog.close("apply");
      } }, t("Guna rekaan terpilih"));
      function paintProposal() {
        const focus = document.activeElement?.dataset.adoption;
        list.replaceChildren(...DESIGNED_STRIP_IDS.map(id => h("div", {},
          h("label", {}, h("input", { type: "checkbox", "data-adoption": id, checked: chosen.includes(id), onchange: e => {
            chosen = e.target.checked ? [...chosen, id] : chosen.filter(item => item !== id); paintProposal();
          } }), t(FRAME_NAMES[id])),
          chosen.includes(id) ? h("button", { type: "button", "data-adoption": `${id}-up`, class: "btn light slim", disabled: chosen.indexOf(id) === 0,
            "aria-label": t("Naikkan {name}", { name: t(FRAME_NAMES[id]) }), onclick: () => {
              const at = chosen.indexOf(id); [chosen[at-1], chosen[at]] = [chosen[at], chosen[at-1]]; paintProposal();
            } }, "↑") : null)));
        proposal.replaceChildren(...proposeStripAdoption(before, chosen).map(id => h("li", {}, t(FRAME_NAMES[id]))));
        apply.disabled = !chosen.length;
        if (focus) list.querySelector(`[data-adoption="${focus}"]:not(:disabled)`)?.focus({ preventScroll: true });
      }
      const cancel = h("button", { type: "button", class: "btn light", onclick: () => dialog.close("cancel") }, t("Batal"));
      const dialog = uiDialog({ title: t("Guna rekaan jalur baharu"), content: h("div", {},
        h("p", {}, t("Cadangan sahaja. Pilihan lama diganti hanya selepas anda menekan Guna. Bingkai gambar tunggal dan kenangan sedia ada dikekalkan.")),
        list, h("h3", {}, t("Susunan yang akan disimpan")), proposal, note), actions: [cancel, apply], onClose: () => dialog.destroy() });
      paintProposal(); dialog.open({ initialFocus: cancel });
      mount(() => dialog.destroy());
    } }, t("Guna rekaan jalur baharu"));
    const selected = h("div", { class: "frame-grid settings-selected-frames" });
    const singlesLibrary = h("div", { class: "frame-grid settings-single-library" });
    const stripsLibrary = h("div", { class: "frame-grid settings-strip-library" });
    const customLibrary = h("div", { class: "settings-custom-library" });
    const count = h("p", { class: "muted", role: "status" });
    const frameControls = h("fieldset", { class: "settings-controls" }, h("legend", {}, t("Bingkai yang tetamu boleh pilih")), count,
      h("h3", {}, t("Sedang digunakan")), selected, h("h3", {}, t("Bingkai gambar tunggal")), singlesLibrary,
      h("h3", {}, t("Kertas jalur gambar")), adopt, stripsLibrary, available,
      h("h3", {}, t("PNG rekaan anda")), customLibrary);
    function draw() {
      const focused = document.activeElement;
      const focusedId = focused?.closest("[data-frame]")?.dataset.frame;
      const action = focused?.dataset.frameAction;
      const hadFocus = focused && frameControls.contains(focused);
      selected.replaceChildren(...frameDraft.map(card));
      singlesLibrary.replaceChildren(...FRAME_IDS.filter(id => !isStripFrame(id) && id !== "custom" && !frameDraft.includes(id)).map(card));
      const strips = DESIGNED_STRIP_IDS.filter(id => !frameDraft.includes(id));
      adopt.hidden = !frameDraft.some(id => LEGACY_STRIP_IDS.includes(id));
      adopt.disabled = editor.model.state.pending;
      stripsLibrary.replaceChildren(...strips.slice(0, 3).map(card));
      available.hidden = strips.length <= 3;
      if (available.open) available.querySelector(".frame-grid").replaceChildren(...strips.slice(3).map(card));
      customLibrary.replaceChildren(...(!frameDraft.includes("custom") ? [card("custom")] : []), overlayControls());
      frameControls.disabled = overlayBusy;
      count.textContent = t("{n} bingkai dipilih. Yang pertama ialah pilihan awal tetamu.", { n: frameDraft.length });
      if (hadFocus && focusedId) {
        const card = frameControls.querySelector(`[data-frame="${focusedId}"]`);
        const target = card?.querySelector(`[data-frame-action="${action}"]:not(:disabled)`) || card?.querySelector("button:not(:disabled)") || available.querySelector("summary");
        target?.focus({ preventScroll: true });
      }
    }
    available.addEventListener("toggle", () => { if (available.open) draw(); });
    editor.bind(state => {
      frameControls.disabled = overlayBusy;
      adopt.disabled = state.pending;
      const changed = JSON.stringify(frameDraft) !== JSON.stringify(state.draft);
      frameDraft = [...state.draft];
      if (changed || !selected.childNodes.length) draw();
      updateSettingsSummary("frames", t("{n} bingkai · Utama: {name}", { n: state.saved.length, name: t(FRAME_NAMES[state.saved[0]]) }), state);
    });
    body.append(frameControls);
    return h("div", {},
      h("p", { class: "settings-explainer" }, t("Bingkai menghias gambar yang dihantar tetamu. Mengubah pilihan ini tidak mengubah gambar yang sudah dihantar.")),
      h("p", { class: "muted" }, cap === null ? t("Pilih bingkai yang boleh digunakan tetamu. Yang pertama ialah pilihan awal mereka.") : t("Pakej anda membenarkan {n} bingkai. Naik taraf untuk semua bingkai.", { n: cap })),
      h("p", { class: "muted" }, t("Sekurang-kurangnya satu bingkai gambar tunggal mesti kekal.")),
      body, editor.node,
      h("a", { class: "link settings-guest-camera", href: `/${slug}/create`, target: "_blank", rel: "noopener" }, t("Cuba sebagai tetamu")),
      h("p", { class: "muted" }, t("Tunggu status Disimpan sebelum membuka kamera tetamu. Tetamu yang sudah membuka kamera perlu memuat semula halaman.")));
  }

  function uploadsSection() {
    const supported = store.supportsUploadSwitch?.(slug) === true;
    const expired = Number.isFinite(expiresAt(event)) && expiresAt(event) <= Date.now();
    let open = event.uploadsOpen !== false, busy = false;
    const description = h("p", { class: "muted" });
    const status = h("p", { class: "settings-save-status", role: "status" });
    const button = h("button", { type: "button", class: "btn light slim", onclick: async () => {
      if (busy || expired) return;
      if (open && !(await confirmDialog({ title: t("Tutup muat naik?"), text: t("Tetamu tidak akan dapat menghantar kenangan baharu sehingga anda membukanya semula. Dinding kenangan masih boleh dilihat."), confirmLabel: t("Tutup muat naik"), danger: true }))) return;
      busy = true; draw(); status.textContent = t("Menyimpan…");
      try {
        if (slug === "demo") await autosave.enqueue(() => store.setSettings(slug, { uploadsOpen: !open }));
        else await autosave.enqueue(() => store.setUploadsOpen(slug, !open));
        open = !open; event.uploadsOpen = open;
        status.textContent = open ? t("Muat naik dibuka semula") : t("Muat naik ditutup"); status.dataset.state = "saved";
        updateSettingsSummary("submissions", submissionSummary());
      } catch { status.textContent = t("Simpanan belum disahkan. Perubahan anda dikekalkan. Cuba simpan semula."); status.dataset.state = "error"; }
      finally { busy = false; draw(); }
    } });
    function draw() {
      description.textContent = !supported ? t("Butiran majlis ini diuruskan oleh Warkah. Hubungi Warkah untuk perubahan.") : expired ? t("Tempoh akses majlis telah tamat. Membuka suis ini tidak memanjangkan tempoh akses.")
        : open ? t("Tetamu boleh menghantar kenangan baharu, tertakluk pada baki ruang pakej dan tempoh akses.") : t("Kiriman baharu dihentikan. Kenangan yang sudah diterbitkan masih boleh dilihat sepanjang tempoh akses.");
      button.textContent = busy ? t("Menyimpan…") : open ? t("Tutup muat naik") : t("Buka semula muat naik");
      button.disabled = busy || expired || !supported; button.classList.toggle("danger", open);
    }
    draw();
    const schedule = slug === "demo" ? null : h("p", { class: "muted" }, t("Tetamu boleh menghantar kenangan dari sehari sebelum majlis (paling banyak {n} kiriman hari itu), pada hari majlis tanpa had, dan sehingga dua hari selepas majlis. Selepas itu muat naik ditutup.", { n: event.uploadsEarlyCap ?? 10 }));
    return h("div", { class: "settings-upload-access" }, h("div", {}, h("h3", {}, t("Muat naik tetamu")), description, schedule), button, status);
  }

  function submissionSummary() {
    const mode = approvalController?.state.saved || settings().autoApprove;
    const label = mode === "all" ? t("Paparkan secara automatik") : mode === "text" ? t("Ucapan teks sahaja dipaparkan automatik") : t("Semak sebelum dipaparkan");
    return `${event.uploadsOpen === false ? t("Kiriman ditutup") : t("Kiriman dibuka")} · ${label}`;
  }

  function approvalPanel() {
    approvalController ||= createApprovalSetting({ initial: settings().autoApprove, save: (value) => autosave.enqueue(() => store.setSettings(slug, { autoApprove: value })), onChange: () => updateApproval?.() });
    const modes = [
      ["off", t("Semak sebelum dipaparkan"), t("Kiriman awam baharu menunggu kelulusan anda sebelum dipaparkan.")],
      ["text", t("Ucapan teks sahaja dipaparkan automatik"), t("Ucapan teks terus dipaparkan. Gambar, jalur gambar, suara dan video awam menunggu semakan.")],
      ["all", t("Paparkan secara automatik"), t("Kiriman awam baharu terus dipaparkan. Anda boleh menyembunyikannya kemudian.")]
    ];
    const choices = modes.map(([value, label, text]) => {
      const input = h("input", { type: "radio", name: `approval-${slug}`, value, onchange: () => approvalController.choose(value) });
      return { value, input, node: h("label", { class: "choice approval-choice" }, input, h("span", {}, h("strong", {}, label), h("span", {}, text))) };
    });
    const group = h("fieldset", { class: "approval-options" }, h("legend", {}, t("Cara memaparkan kenangan baharu")), ...choices.map((c) => c.node));
    const saving = h("p", { class: "approval-save-status", role: "status", "aria-live": "polite", "aria-atomic": "true" });
    const example = h("div", { class: "approval-example", "aria-live": "polite", "aria-atomic": "true" });
    const retry = h("button", { type: "button", class: "btn light slim approval-retry", hidden: true, onclick: () => approvalController.retry() }, t("Cuba simpan semula"));
    updateApproval = () => {
      const state = approvalController.state;
      const value = state.phase === "saving" ? state.attempted : state.saved;
      group.disabled = state.phase === "saving";
      group.setAttribute("aria-busy", String(group.disabled));
      choices.forEach((choice) => { choice.input.checked = choice.value === value; choice.node.classList.toggle("on", choice.value === value); });
      saving.dataset.state = state.phase;
      saving.textContent = state.phase === "saving" ? t("Menyimpan… Tetapan baharu belum disahkan.")
        : state.phase === "saved" ? t("Tetapan paparan disimpan.")
        : state.phase === "error" ? t("Tidak dapat menyimpan. Tetapan terakhir yang berjaya disimpan masih dipilih. Cuba simpan semula atau pilih pilihan lain.")
        : t("Tetapan semasa. Pilih pilihan lain untuk menyimpan perubahan.");
      retry.hidden = state.phase !== "error";
      updateSettingsSummary("submissions", submissionSummary());
      example.replaceChildren(h("h3", {}, t("Apa yang tetamu akan lihat")),
        ...(value === "all" ? [h("p", {}, t("Dipaparkan: semua tetamu yang mempunyai akses ke dinding majlis boleh melihat kiriman awam baharu."))]
          : value === "text" ? [h("p", {}, t("Ucapan teks: semua tetamu yang mempunyai akses ke dinding boleh melihatnya terus.")), h("p", {}, t("Gambar dan media lain: penghantar melihat status menunggu pada telefon yang digunakan. Tetamu lain belum boleh melihatnya."))]
          : [h("p", {}, t("Menunggu: penghantar melihat status menunggu pada telefon yang digunakan. Tetamu lain belum boleh melihatnya sehingga anda meluluskan."))]));
    };
    updateApproval();
    const panel = h("div", { class: "settings-approval", id: "approval-settings" },
      h("p", { class: "settings-autosave-note muted" }, t("Pilihan kelulusan disimpan serta-merta. Kiriman peribadi kekal peribadi.")), group, saving, retry, example,
      h("p", { class: "approval-note" }, t("Perubahan ini hanya untuk kiriman baharu. Kenangan yang sudah menunggu mesti diluluskan melalui Semakan.")),
      h("button", { type: "button", class: "linkbtn settings-review-link", onclick: openPending }, t("Semak kenangan")));
    return panel;
  }

  function privacyContent() {
    return h("div", { class: "settings-privacy" },
      h("p", { class: "approval-note" }, t("Kelulusan tidak menjadikan kiriman peribadi terbuka kepada tetamu. Gambar Imbas kembali yang anda tambah sendiri terus diluluskan.")),
      "framesCap" in event ? h("p", { class: "approval-note" }, t("Nota suara dan video peribadi hanya untuk pengantin. Ia tidak masuk giliran semakan awam.")) : null,
      h("p", { class: "approval-note" }, t("Sesiapa yang mempunyai pautan atau kod majlis boleh membuka dinding semasa tempoh akses. Ini bukan tetapan carian atau penyenaraian awam.")));
  }

  function settingsTab() {
    // Keep drafts and expanded sections when a moderation refresh or dashboard tab redraws.
    if (settingsView) return [settingsView];
    const s = settings();
    const thanks = h("textarea", { rows: 4, maxlength: 400, id: `settings-thanks-input-${slug}`, placeholder: t("Contoh: Terima kasih kerana hadir dan meraikan hari bahagia kami.") }, s.thanks || "");
    const preview = h("p", { class: "settings-thanks-preview" });
    const count = h("span", { class: "muted settings-character-count" });
    const thanksEditor = settingSave({ key: "thanks" });
    thanks.addEventListener("input", () => thanksEditor.model.edit(thanks.value, { delay: 500 }));
    thanksEditor.bind(state => {
      thanks.disabled = false;
      if (thanks.value !== state.draft) thanks.value = state.draft;
      preview.textContent = state.draft.trim() || t("Tiada mesej tambahan. Pengesahan kiriman biasa masih dipaparkan.");
      count.textContent = `${state.draft.length}/400`;
      updateSettingsSummary("thanks", state.saved.trim() ? t("Mesej sendiri digunakan") : t("Tanpa mesej tambahan"), state);
    });
    const thanksContent = h("div", {},
      h("label", { class: "field flat" }, t("Mesej terima kasih (pilihan)"), thanks, count),
      h("div", { class: "settings-message-preview" }, h("h3", {}, t("Pratonton mesej")), preview),
      h("p", { class: "muted" }, t("Mesej ini tidak menukar status kiriman. Tetamu masih melihat sama ada kiriman menunggu, peribadi atau diterbitkan.")), thanksEditor.node);
    const laneCaption = h("input", { type: "text", maxlength: 80, placeholder: t("Kapsyen (pilihan), cth. Kali pertama kami berjumpa") });
    const laneFile = h("input", { type: "file", accept: "image/*", hidden: true });
    const laneStatus = h("p", { class: "settings-save-status", role: "status" });
    let coupleBusy = false;
    const laneButton = h("button", { type: "button", class: "btn light slim", disabled: !loaded || loadError || (event.memoryCap != null && all.length >= event.memoryCap) || (Number.isFinite(expiresAt(event)) && expiresAt(event) <= Date.now()), onclick: () => laneFile.click() }, icon("images"), t("Pilih gambar"));
    laneFile.addEventListener("change", async () => {
      const file = laneFile.files[0]; if (!file || laneButton.disabled) return;
      coupleBusy = true; laneButton.disabled = true; laneCaption.disabled = true; laneStatus.textContent = t("Memuat naik…");
      const url = URL.createObjectURL(file);
      try {
        const small = await shrink(url);
        const blob = await polaroid({ photo: small.url, event, caption: laneCaption.value.trim() });
        await store.addMemory(slug, { type: "photo", name: `${displayNames(event.couple.first, event.couple.second)}`, message: laneCaption.value.trim(), frame: "polaroid", source: "couple" }, blob, { status: "approved" });
        laneCaption.value = ""; laneFile.value = ""; laneStatus.textContent = t("Ditambah ke dinding"); load();
      } catch { laneStatus.textContent = t("Gambar tidak dapat ditambah. Semak baki ruang dan tempoh akses. Kapsyen anda dikekalkan; cuba pilih gambar semula."); }
      finally { URL.revokeObjectURL(url); coupleBusy = false; laneCaption.disabled = false; refreshCoupleCapacity(); }
    });
    refreshCoupleCapacity = () => {
      laneButton.disabled = coupleBusy || !loaded || loadError || (event.memoryCap != null && all.length >= event.memoryCap) || (Number.isFinite(expiresAt(event)) && expiresAt(event) <= Date.now());
      const cap = settingsView?.querySelector(".wk-couple-cap");
      if (cap && event.memoryCap != null) cap.textContent = t("{used}/{cap} kiriman tersimpan. Padam melalui Semakan atau naik taraf untuk menambah ruang.", { used: all.length, cap: event.memoryCap });
    };
    const wall = normalizeWall(event.wall);
    const frames = effectiveFrames(event.frameIds, null);
    settingsView = h("div", { class: "settings-page" },
      h("header", { class: "settings-intro" }, h("p", { class: "eyebrow" }, event.name), h("h1", {}, t("Tetapan majlis")),
        h("p", { class: "muted" }, t("Tetapan ini untuk majlis yang dipilih sahaja. Setiap bahagian menerangkan kesan, pengguna dan cara ia disimpan."))),
      settingsGroup("submissions", t("Kiriman & kelulusan"), t("Kawal kiriman baharu dan bila ia muncul di galeri tetamu."), submissionSummary(),
        typeof store.setUploadsOpen === "function" ? uploadsSection() : null, approvalPanel()),
      settingsGroup("privacy", t("Privasi & siapa boleh melihat"), t("Fahami akses awam dan kiriman peribadi."), t("Penerangan sahaja"), privacyContent()),
      (slug === "demo" || "framesCap" in event) ? settingsGroup("frames", t("Bingkai kamera"), t("Pilihan bingkai semasa tetamu mengambil atau memuat naik gambar."), t("{n} bingkai · Utama: {name}", { n: frames.length, name: t(FRAME_NAMES[frames[0]]) }), framesSection()) : null,
      settingsGroup("thanks", t("Mesej terima kasih"), t("Ucapan tambahan pada halaman selepas tetamu menghantar kenangan."), s.thanks?.trim() ? t("Mesej sendiri digunakan") : t("Tanpa mesej tambahan"), thanksContent),
      (slug === "demo" || "framesCap" in event) ? settingsGroup("screen", t("Skrin majlis"), t("Paparan automatik pada TV atau projektor. Pilihan, jika anda menggunakan skrin."), `${t(WALL_LAYOUTS.find(([id]) => id === wall.layout)[1])} · ${t("{n} saat", { n: wall.seconds })}`, wallSection()) : null,
      settingsGroup("couple-photos", t("Gambar pasangan"), t("Tambah gambar lama anda berdua sebelum majlis."), t("Terus dipaparkan kepada tetamu"),
        h("p", { class: "settings-explainer" }, t("Gambar yang anda tambah di sini terus diluluskan untuk dinding awam. Ia menggunakan ruang kiriman pakej, termasuk dalam pelan percuma.")),
        h("p", { class: "wk-couple-cap", role: "status" }, event.memoryCap != null ? t("{used}/{cap} kiriman tersimpan. Padam melalui Semakan atau naik taraf untuk menambah ruang.", { used: all.length, cap: event.memoryCap }) : t("Kiriman ini menggunakan ruang pakej biasa.")),
        h("label", { class: "field flat" }, t("Kapsyen"), laneCaption), laneButton, laneFile, laneStatus,
        h("button", { type: "button", class: "linkbtn", onclick: () => { tab = "semakan"; pendView = "approved"; render(); window.scrollTo(0, 0); } }, t("Lihat atau buang melalui Semakan"))),
      h("footer", { class: "settings-footer muted" }, isSecured(slug) ? t("Tetapan ini hanya untuk majlis yang sedang dipilih.") : t("Mod demo: perubahan disimpan dalam pelayar ini sahaja.")));
    const index = h("nav", { class: "wk-settings-index", "aria-label": t("Pada halaman ini") }, ...[...settingsGroups].map(([id, value]) => {
      const current = h("span", {}, value.textContent); settingsIndex.set(id, current);
      const group = settingsView.querySelector(`#settings-${id}`);
      return h("a", { href: `#settings-${id}`, onclick: e => { e.preventDefault(); group.open = true; history.replaceState(history.state, "", `#settings-${id}`); group.querySelector("summary").focus(); group.scrollIntoView({ block: "start", behavior: "instant" }); } }, h("strong", {}, group.querySelector("h2").textContent), current);
    }));
    settingsView.querySelector(".settings-intro").after(index);
    if (location.hash) requestAnimationFrame(() => {
      const target = settingsView.querySelector(`[id="${CSS.escape(location.hash.slice(1))}"]`);
      if (target) { for (let group = target.closest("details"); group; group = group.parentElement?.closest("details")) group.open = true; target.scrollIntoView({ block: "start", behavior: "instant" }); }
    });
    return [settingsView];
  }

  const editNotice = h("p", { id: "admin-edit-note", class: "admin-action-note", hidden: canEditEvent },
    t(slug === "demo" ? "Demo menggunakan butiran contoh yang tetap. Cipta majlis anda untuk mengubah nama, tarikh dan tempat." : "Butiran majlis ini diuruskan oleh Warkah. Hubungi Warkah untuk perubahan."),
    slug === "demo" ? h("a", { href: "/app", onclick: (e) => { e.preventDefault(); go("/app"); } }, t("Buka akaun pasangan")) : null);
  const editError = h("p", { class: "admin-action-error", role: "alert", hidden: true });
  const editButton = h("button", { type: "button", class: "btn primary", disabled: !canEditEvent, "aria-describedby": canEditEvent ? null : "admin-edit-note", onclick: async () => {
    editButton.disabled = true; editButton.setAttribute("aria-busy", "true"); editError.hidden = true;
    editButton.replaceChildren(icon("timer"), t("Membuka…"));
    try { await openEventEditor(tab); }
    catch { editError.textContent = t("Butiran majlis tidak dapat dibuka. Cuba lagi melalui butang Ubah majlis."); editError.hidden = false; }
    finally { editButton.disabled = false; editButton.removeAttribute("aria-busy"); editButton.replaceChildren(icon("pen"), t("Ubah majlis")); }
  } }, icon("pen"), t("Ubah majlis"));
  const eventActions = h("nav", { class: "admin-event-actions", "aria-label": t("Tindakan majlis") },
    h("a", { class: "btn light", href: guestPreviewPath(slug), target: "_blank", rel: "noopener", "aria-label": t("Pratonton tetamu — dibuka dalam tab baharu") }, icon("expand"), t("Pratonton tetamu")), editButton);

  // A wedding with more than one event (akad and reception): a small switch under the title to move between their dashboards.
  const switcher = h("nav", { class: "evswitch", "aria-label": t("Majlis lain"), hidden: true });
  (async () => {
    if (slug === "demo") return;
    try {
      const weddings = await store.account?.listWeddings?.();
      const mine = weddings?.find((w) => (w.events || []).some((e) => e.slug === slug));
      if (!mine || mine.events.length < 2) return;
      switcher.replaceChildren(...mine.events.map((e) => h("button", { type: "button", class: e.slug === slug ? "on" : "", "aria-current": e.slug === slug ? "page" : null, onclick: () => e.slug !== slug && go(dashboardPath(e.slug)) }, e.name)));
      switcher.hidden = false;
    } catch { /* a switch is a convenience: without it the dashboard works the same */ }
  })();
  load();
  root.refreshLanguage = () => { settingsView = null; settingsGroups.clear(); render(); };
  mount(() => { disposed = true; loadRequest++; autosave.dispose(); for (const url of frameSamples.values()) URL.revokeObjectURL(url); });
  root.append(
    h("div", { class: "adminhead" },
      h("div", { class: "brandbar" }, brandLock(),
        h("span", { class: "brandright" }, isSecured(slug) ? h("button", { class: "linkbtn", onclick: async () => { await store.signOut(); go("/app"); } }, t("Log keluar")) : null, langLinks())),
      h("header", { class: "bar" },
        h("a", { class: "admin-home-link", href: accountEventPath(slug), onclick: (e) => { e.preventDefault(); go(accountEventPath(slug)); } }, icon("back"), t("Majlis saya")),
        h("h1", {}, `${displayNames(event.couple.first, event.couple.second)}`, h("span", { class: "sub" }, [t("Dashboard majlis"), event.name, isSecured(slug) ? store.user?.email : t("Mod demo")].filter(Boolean).join(" · "))),
        h("span", { class: "pkg" }, packageName(event.package))),
      switcher, eventActions, editNotice, editError),
    h("div", { class: "approval-dashboard-status" }, demoNotice(slug), freeAllowance, pendingShortcut), tabsEl, body, modal, undoBar);
  return root;
}
