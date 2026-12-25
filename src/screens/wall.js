import {cassettePlayer} from '../lib/cassette-player.js';
import {cassetteArt} from '../lib/cassette-art.js';
import {wishNote} from '../lib/wish-note.js';
import { displayNames } from "../lib/names.js";
import {memoryCard} from "../lib/memory-card.js";
import { recoveryLink } from "../lib/upload-recovery.js";
import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { feature } from "../lib/events.js";
import { shareOrSave, fetchBlob } from "../lib/share.js";
import { clipExt } from "../lib/media.js";
import { REACTIONS, LEGACY_REACTIONS, DEFAULT_REACTION, totalReactions } from "../lib/reactions.js";
import { commentError, reactionError } from "../lib/guest-errors.js";
import { toneOf, messageCard, storyCard } from "../lib/frames.js";
import { t, langSwitch } from "../lib/i18n.js";
import { challengeBoard } from "../lib/challenges.js";
import { captionOverlay } from "../lib/captions.js";
import { storyVideo, canStoryVideo } from "../lib/story-video.js";
import { openSheet } from "../lib/sheet.js";
import { ago } from "../lib/time.js";
import { confirmDialog } from "../lib/confirm.js";
import { commentsReadable, moderationActions } from "../lib/review.js";
import { quizFor } from "../lib/quiz.js";
import { readMine, mergeMine, forgetMine, updateMine } from "../lib/mine.js";
import { openPlayer } from "../lib/wall-player.js";
import { openMemoryViewer } from "../lib/memory-viewer.js";
import { byline } from "../lib/guest-print.js";
import { dropPrints } from "../lib/gsap-motion.js";
import { quizCard } from "../lib/quiz-card.js";
import { uploadsNotice, earlyNote } from "../lib/uploads-notice.js";

const isPhoto = (m) => m.type === "photo" || m.type === "strip";
const isClip = (m) => m.type === "video" || m.type === "boomerang";
const initials = (name) => (name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "?";
const topEmoji = (counts = {}) => [...REACTIONS, ...LEGACY_REACTIONS].filter((e) => counts[e]).sort((a, b) => counts[b] - counts[a])[0];
// what a screen reader hears for each reaction (the emoji themselves are not read reliably)
const REACTION_NAMES = { "\u2764\ufe0f": "Sayang", "\ud83d\ude02": "Gelak", "\ud83e\udd32": "Doa", "\ud83d\ude0d": "Suka", "\ud83d\udd25": "Hebat", "\ud83e\udd79": "Terharu", "\ud83d\udc4f": "Tepuk" };
const reactionName = (e) => t(REACTION_NAMES[e] || "Reaksi");

// Story format for one memory: a framed photo or wish becomes a 1080 x 1920 picture, a clip becomes a 9:16 video.
async function shareStory(m, event) {
  if (isClip(m)) {
    toast(t("Menyediakan video Story… ia sepanjang klip."));
    const out = await storyVideo({ event, clip: await fetchBlob(m.mediaUrl), type: m.type, from: m.name, captions: m.captions });
    return shareOrSave(out.blob, `story.${out.ext}`, event.hashtag || "");
  }
  const image = m.type === "message" ? await messageCard({ event, name: m.name, message: m.message, tone: toneOf(m) }) : await fetchBlob(m.mediaUrl);
  return shareOrSave(await storyCard({ event, image, from: m.name }), "story.jpg", event.hashtag || "");
}
const canStory = (m, event) => feature(event, "share") && (isPhoto(m) || m.type === "message" || (isClip(m) && canStoryVideo()));


// voice note: a play button, a little waveform that fills as it plays, and the length
function voiceRow(m) {
  const cassette=cassettePlayer({src:m.mediaUrl,name:m.name});
  cassette.el.cleanup=()=>cassette.dispose();return cassette.el;
}


/* ---------- sheet: reactions, comments, save ---------- */
// moderate: the couple sees a delete button on each comment and no comment form.
/** The memory itself, for the couple's detail sheet: the picture, the clip, the voice note or the wish on its paper. */
function moderationPreview(m) {
  const wrap = (...kids) => h("div", { class: "sheet-media" }, ...kids);
  if (isPhoto(m)) return wrap(h("img", { src: m.mediaUrl, alt: "" }), m.message ? h("p", { class: "sheet-caption" }, m.message) : null);
  if (isClip(m)) return wrap(h("video", { src: m.mediaUrl, controls: true, playsinline: true, preload: "metadata" }), m.message ? h("p", { class: "sheet-caption" }, m.message) : null);
  if (m.type === "voice") return wrap(voiceRow(m));
  return wrap(wishNote({message:m.message,tone:toneOf(m),className:"sheet-wish"}));
}

const MOD = { approve: [t("Luluskan"), t("Diluluskan"), "approved"], reject: [t("Tolak"), t("Ditolak"), "rejected"], hide: [t("Sembunyikan"), t("Disembunyikan"), "rejected"] };

/** Edit and delete for a guest's own memory (like Instagram: only on your own post). null when it is not theirs or the store cannot. */
export function ownControls(m, { slug, close, onAction, expand = false, compact = false }) {
  const store = getStore();
  if (!(m.mine || m.waiting) || !m.clientId || !store.supportsOwnEdit?.(slug)) return null;
  const oname = h("input", { type: "text", maxlength: 60, value: m.name || "", "aria-label": t("Nama") });
  const otext = h("textarea", { maxlength: 400, rows: 3, "aria-label": t("Kapsyen gambar (pilihan)") }, m.message || "");
  const save = h("button", { type: "button", class: "btn slim primary", onclick: async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    try {
      const patch = { name: oname.value.trim() || m.name, message: otext.value.trim() };
      if (m.type === "message" && !patch.message) { toast(t("Isi nama dan komen.")); btn.disabled = false; return; }
      const saved = await store.editOwnMemory(slug, m.id, m.clientId, patch);
      // an approved memory whose words changed goes back for the couple's look (the server decides, by their approval setting)
      const waiting = saved?.status === "pending" && m.status === "approved";
      if (saved?.status) patch.status = saved.status;
      Object.assign(m, patch); updateMine(localStorage, slug, m.id, patch);
      toast(waiting ? t("Disimpan. Ia akan dipaparkan semula selepas diluluskan.") : t("Disimpan")); close(); onAction({ edited: true });
    } catch (err) { console.error(err); toast(t("Tidak dapat menyimpan. Cuba lagi.")); btn.disabled = false; }
  } }, t("Simpan"));
  const form = h("div", { class: "own-edit", hidden: !expand }, h("label", {}, t("Nama"), oname), h("label", {}, t("Kapsyen gambar (pilihan)"), otext), save);
  const edit = h("button", { type: "button", class: "btn slim light", onclick: () => { if (compact) { close(); onAction({ edit: true }); } else form.hidden = !form.hidden; } }, icon("edit"), t("Sunting"));
  const remove = h("button", { type: "button", class: "btn slim light danger", onclick: async (e) => {
    const btn = e.currentTarget;
    if (!(await confirmDialog({ title: t("Padam kenangan ini?"), text: t("Ia akan dipadam untuk selama-lamanya, bersama komen dan reaksinya."), confirmLabel: t("Padam"), danger: true }))) return;
    btn.disabled = true;
    try { await store.removeOwnMemory(slug, m.id, m.clientId); forgetMine(localStorage, slug, m.id); toast(t("Dipadam")); close(); onAction({ removed: true }); } catch (err) { console.error(err); toast(t("Tidak dapat memadam. Cuba lagi.")); btn.disabled = false; }
  } }, icon("close"), t("Padam"));
  return h("div", { class: "own-actions" }, h("div", { class: "btnrow" }, edit, remove), compact ? null : form);
}

export function openMemorySheet(m, { slug, event, moderate = false, editFirst = false, onChange = () => {}, onAction = () => {} }) {
  const store = getStore();
  let counts = { ...(m.reactions || {}) };
  let mine = store.myReaction?.(slug, m.id) || null;
  const title = h("span", { class: "serif" }, m.type === "message" ? t("Ucapan {name}", { name: m.name || t("Tetamu") }) : t("Kenangan {name}", { name: m.name || t("Tetamu") }));
  const total = h("span", { class: "muted" });
  const grid = h("div", { class: "egrid" });
  const list = h("div", { class: "clist" });
  const drawReactions = () => {
    total.textContent = t("{n} reaksi", { n: totalReactions(counts) });
    const shown = [...REACTIONS, ...LEGACY_REACTIONS.filter((e) => counts[e])];
    grid.replaceChildren(...shown.map((e) => h("button", { class: `ebtn${mine === e ? " on" : ""}`, "aria-pressed": String(mine === e), "aria-label": e, disabled: moderate, onclick: async () => {
      try {
        const r = await store.react(slug, m.id, e);
        counts = r.reactions; mine = r.mine; drawReactions(); onChange({ counts, mine });
      } catch (err) { console.error(err); toast(t(reactionError(err).text)); }
    } }, h("span", {}, e), h("small", {}, String(counts[e] || 0)))));
  };
  const live = !moderate || commentsReadable(m.status); // a memory that is not live has no reactions or comments yet
  const load = async () => {
    if (!live) { list.replaceChildren(h("p", { class: "muted none" }, t("Komen dan reaksi boleh dilihat selepas kenangan ini diluluskan."))); return; }
    try {
      const items = await store.listComments(slug, m.id);
      list.replaceChildren(...(items.length ? items.map((c) => h("div", { class: "citem" },
        h("span", { class: "av" }, initials(c.name)),
        h("div", {}, h("p", { class: "cn" }, h("b", {}, c.name || t("Tetamu")), h("span", {}, ` · ${ago(c.createdAt)}`)), h("p", { class: "ct" }, c.text)),
        moderate ? h("button", { class: "x", "aria-label": t("Padam komen"), onclick: async () => { await store.removeComment(slug, m.id, c.id); load(); } }, icon("close")) : null)) : [h("p", { class: "muted none" }, t("Belum ada komen."))]));
      onChange({ counts, mine, comments: items.length });
    } catch (err) { console.error(err); list.replaceChildren(h("p", { class: "muted none" }, t("Komen tidak dapat dimuatkan."))); }
  };
  const remembered = (() => { try { return localStorage.getItem("kenang-name") || ""; } catch { return ""; } })();
  const name = h("input", { type: "text", maxlength: 40, placeholder: t("Nama anda"), value: remembered, "aria-label": t("Nama anda") });
  const text = h("input", { type: "text", maxlength: 200, placeholder: t("Tulis komen…"), "aria-label": t("Tulis komen…") });
  let commentId = crypto.randomUUID(); // one per comment: pressing send again after a lost answer reuses it, so it is posted once
  const send = h("button", { class: "sendbtn", "aria-label": t("Hantar"), onclick: async () => {
    if (!text.value.trim() || !name.value.trim()) { toast(t("Isi nama dan komen.")); return; }
    send.disabled = true;
    try {
      await store.addComment(slug, m.id, { name: name.value.trim(), text: text.value.trim(), clientId: commentId });
      commentId = crypto.randomUUID();
      try { localStorage.setItem("kenang-name", name.value.trim()); } catch { /* private mode */ }
      text.value = ""; await load();
    } catch (err) { console.error(err); toast(t(commentError(err).text)); }
    send.disabled = false;
  } }, icon("send"));
  text.addEventListener("keydown", (e) => e.key === "Enter" && send.click());
  const raw = m.mediaUrl && (isPhoto(m) || isClip(m)) && feature(event, "share") ? h("button", { class: "btn light slim", onclick: async () => { const blob = await fetchBlob(m.mediaUrl); shareOrSave(blob, `kenangan-${m.id.slice(0, 6)}.${blob.type.startsWith("video/") ? clipExt(blob) : "jpg"}`, event.hashtag || ""); } }, icon("download"), t("Simpan")) : null;
  const story = !moderate && canStory(m, event) ? h("button", { class: "btn light slim", onclick: async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    try { await shareStory(m, event); } catch (err) { console.error(err); toast(t("Kad Story tidak dapat disediakan.")); }
    btn.disabled = false;
  } }, icon("share"), t("Kongsi ke Story")) : null;
  // what the couple can do with it, by where it stands: approve, hide or delete without leaving the sheet
  const act = (key) => h("button", { class: `btn slim ${key === "approve" ? "primary" : "light"}`, onclick: async (e) => {
    const [, done, status] = MOD[key];
    e.currentTarget.disabled = true;
    try { await store.setStatus(slug, m.id, status); toast(done); sheet.close(); onAction({ id: m.id, from: m.status, to: status, label: `${done} · ${m.name || t("Tetamu")}` }); } catch (err) { console.error(err); toast(t("Tidak dapat menukar. Cuba lagi.")); e.currentTarget.disabled = false; }
  } }, MOD[key][0]);
  const del = () => h("button", { class: "btn slim light danger", onclick: async () => {
    if (!(await confirmDialog({ title: t("Padam kenangan ini?"), text: t("Ia akan dipadam untuk selama-lamanya, bersama komen dan reaksinya."), confirmLabel: t("Padam"), danger: true }))) return;
    try { await store.removeMemory(slug, m.id); toast(t("Dipadam")); sheet.close(); onAction(); } catch (err) { console.error(err); toast(t("Tidak dapat memadam. Cuba lagi.")); }
  } }, t("Padam"));
  const actions = moderate ? h("div", { class: "btnrow sheet-actions" }, moderationActions(m.status).map((key) => (key === "delete" ? del() : act(key)))) : null;
  const ownBox = !moderate ? ownControls(m, { slug, close: () => sheet.close(), onAction, expand: editFirst }) : null;
  const detailCard = (!moderate||isClip(m))&&!m.waiting ? memoryCard(m,{event}) : null;
  const sheet = openSheet(h("div", { class: "sheet-body" },
    detailCard?.el || (moderate ? moderationPreview(m) : null),
    h("div", { class: "sheet-title" }, title, live ? total : null),
    actions,
    ownBox,
    live ? grid : null, live ? h("div", { class: "sep" }) : null, list,
    moderate ? null : h("div", { class: "cform" }, h("div", { class: "cfields" }, name, text), send),
    raw, story),{onClose:()=>detailCard?.dispose()});
  drawReactions();
  load();
  return sheet;
}


/* ---------- one memory on the wall: a print on a table ---------- */
const TILTS = [-1.4, 1.1, -0.7, 1.5, -1.1, 0.6, -1.6, 0.9];
const ROW = 9; // prints on one rope
const CHUNK = 27; // how many prints are put on the table at a time; more are added as the guest scrolls down

const ownReceipt = (m) => m.private ? t("Resit: untuk pengantin sahaja") : m.status === "pending" ? t("Resit: menunggu kelulusan") : t("Salinan kiriman anda pada peranti ini");
const subOf = (m) => (m.waiting ? ownReceipt(m) : m.mine ? t("Baru · anda") : m.source === "couple" && m.message ? m.message : ago(m.createdAt));

// The reaction control on a print: one tap sends a heart (tap again to take it back); press and hold opens the fan of all of them.
// The memory sheet has every reaction as a plain button too, for anyone who cannot hold.
function reactControl(m, { slug }, onChange) {
  const store = getStore();
  let counts = { ...(m.reactions || {}) };
  let mine = store.myReaction?.(slug, m.id) || null;
  const btn = h("button", { type: "button", class: "pr-react", "aria-haspopup": "true" });
  const draw = () => {
    const total = totalReactions(counts);
    btn.classList.toggle("mine", Boolean(mine));
    btn.replaceChildren(h("span", { class: "em", "aria-hidden": "true" }, mine || topEmoji(counts) || "♡"), total ? String(total) : "");
    btn.setAttribute("aria-label", `${t("Reaksi untuk kenangan {name}", { name: m.name || t("Tetamu") })}, ${t("{n} reaksi", { n: total })}${mine ? `, ${t("dipilih")}` : ""}`);
  };
  const send = async (emoji) => {
    try {
      const r = await store.react(slug, m.id, emoji);
      counts = r.reactions; mine = r.mine; m.reactions = counts; draw(); onChange?.();
    } catch (err) { console.error(err); toast(t(reactionError(err).text)); }
  };
  let timer = 0, held = false;
  btn.addEventListener("pointerdown", () => { held = false; clearTimeout(timer); timer = setTimeout(() => { if (!btn.isConnected) return; held = true; openFan(btn, { counts, mine, send }); }, 400); });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) btn.addEventListener(ev, () => clearTimeout(timer));
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
  btn.addEventListener("click", (e) => { e.stopPropagation(); if (held) { held = false; return; } send(mine || DEFAULT_REACTION); });
  btn.addEventListener("keydown", (e) => { if (e.key === "ArrowUp" || (e.shiftKey && e.key === "F10")) { e.preventDefault(); openFan(btn, { counts, mine, send }); } });
  draw();
  btn.sync = (c, mn) => { counts = c; mine = mn; draw(); };
  return btn;
}

// The fan: a paper tab above the print with every reaction, 52 px wide at least, each with its name and count.
function openFan(anchor, { counts, mine, send }) {
  document.querySelector(".fan")?.dismiss?.();
  const shown = [...REACTIONS, ...LEGACY_REACTIONS.filter((e) => counts[e])];
  const close = () => { fan.remove(); document.removeEventListener("pointerdown", away, true); document.removeEventListener("keydown", esc, true); anchor.focus?.(); };
  const away = (e) => { if (!fan.contains(e.target)) close(); };
  const esc = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  const fan = h("div", { class: "fan", role: "menu", "aria-label": t("Reaksi") },
    shown.map((e) => h("button", { type: "button", role: "menuitemradio", "aria-checked": String(mine === e), class: mine === e ? "on" : "", onclick: () => { send(e); close(); } },
      h("span", { class: "em", "aria-hidden": "true" }, e), h("small", {}, reactionName(e)), h("b", {}, counts[e] ? String(counts[e]) : ""))));
  fan.dismiss = close;
  (anchor.closest("dialog") || document.body).append(fan);
  const r = anchor.getBoundingClientRect();
  const w = fan.offsetWidth;
  fan.style.top = `${Math.max(8, r.top - fan.offsetHeight - 8)}px`;
  fan.style.left = `${Math.min(Math.max(8, r.right - w), innerWidth - w - 8)}px`;
  document.addEventListener("pointerdown", away, true);
  document.addEventListener("keydown", esc, true);
  fan.querySelector("button")?.focus();
  if (navigator.vibrate && !matchMedia("(prefers-reduced-motion: reduce)").matches) try { navigator.vibrate(12); } catch { /* not allowed here */ }
}

/* ---- v2: the wall is a washing line. Each memory is a print pegged on a rope, three to a row, swaying a little; a tap lowers it for a close look. ---- */
const ropeSvg = () => {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "pw-rope"); svg.setAttribute("viewBox", "0 0 390 40"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(NS, "path"); path.setAttribute("d", "M-10 4 Q195 40 400 4"); svg.append(path);
  return svg;
};

// the small picture on the line: a photo, a wish on maroon, or a dark card with the clip or voice icon (they play when the print is lowered)
function lineMedia(m) {
  if (m.waiting) {
    if (isPhoto(m)) return h("div", { class: "pr-pic" }, m.thumb ? h("img", { src: m.thumb, alt: "" }) : null);
    if (m.type === "message") return wishNote({message:m.message,tone:m.frame,className:"pr-wish",compact:true});
    if(m.type==="voice")return h("div",{class:"pr-pic wk-cassette-thumb"},cassetteArt({name:m.name,compact:true}).el);
    return h("div", { class: "pr-pic face" }, icon(m.type === "voice" ? "voice" : "video"));
  }
  if (m.type === "strip") return h("div", { class: "pr-pic strip" }, h("img", { src: m.mediaUrl, alt: "", loading: "lazy" }));
  if (isPhoto(m)) return h("div", { class: "pr-pic" }, h("img", { src: m.mediaUrl, alt: "", loading: "lazy" }));
  if (isClip(m)) return h("div", { class: "pr-pic face wk-clip-thumb" }, icon(m.type === "boomerang" ? "boomerang" : "video"));
  if (m.type === "voice") return h("div", {class:"pr-pic wk-cassette-thumb"},cassetteArt({name:m.name,compact:true}).el);
  return wishNote({message:m.message,tone:toneOf(m),className:"pr-wish",compact:true});
}

// the big picture when a print is lowered: the whole photo, the clip with its controls, the voice note's player, the wish at reading size
function liftMedia(m) {
  if (m.waiting) return lineMedia(m);
  if (m.type === "strip" || isPhoto(m)) return h("div", { class: `pr-pic big${m.type === "strip" ? " strip" : ""}` }, h("img", { src: m.mediaUrl, alt: m.message || t("Kenangan") }));
  if (isClip(m)) return h("div", { class: "pr-pic big clip" }, m.type === "boomerang"
    ? h("video", { src: m.mediaUrl, autoplay: true, loop: true, muted: true, playsinline: true })
    : h("video", { src: m.mediaUrl, controls: true, playsinline: true, preload: "metadata" }));
  if (m.type === "voice") return h("div", { class: "pr-voice big" }, voiceRow(m));
  return wishNote({message:m.message,tone:toneOf(m),className:"pr-wish big"});
}

function lineTile(m, i, { fresh, lift }) {
  const label = m.waiting ? ownReceipt(m) : (m.name || t("Tetamu"));
  const tile = h("button", { type: "button", class: `pr line${m.mine ? " mine" : ""}${m.waiting ? " waiting" : ""}${fresh ? " fresh" : ""}${m.type === "message" ? " plain" : m.type === "voice" ? " audio-note" : ""}`, style: `--tilt:${TILTS[i % TILTS.length]}deg;--sd:${(-((i * 0.7) % 3.4)).toFixed(2)}s`,
    "aria-label": `${label}${m.waiting ? "" : `, ${subOf(m)}`}`, onclick: () => lift(i) },
    h("i", { class: "peg", "aria-hidden": "true" }), lineMedia(m), h("span", { class: "pr-note" }, m.type !== "message" && m.message ? h("span", { class: "pr-cap" }, m.message) : null, byline(m, m.waiting ? t("Kiriman anda") : m.name || t("Tetamu"))));
  return tile;
}

/* ---------- the wall ---------- */
export function wall({ event, slug, go, rerender, mount }) {
  const store = getStore();
  const names = `${displayNames(event.couple.first, event.couple.second)}`;
  const uploadsOpen = event.uploadsOpen !== false;
  const hasChallenges = Boolean(feature(event, "prompts") && event.prompts?.length);
  const quizCount = quizFor(event, store.getSettings?.(slug)).length;
  const scrollKey = `kenang-wallview-${slug}`;
  let items = [];
  let loaded = false, failed = false, refreshFailed = false;
  let filter = "all";
  let shown = CHUNK;
  let held = [];       // memories that arrived while the guest was reading further down: told about, never pushed in under their finger
  let closeDetail=null;
  let view = [];       // what the table currently lists, for adding more prints as the guest scrolls
  let rendered = 0;

  // keep the guest's place when they go to take a photo, play the quiz and come back
  const leave = (path) => {
    try { sessionStorage.setItem(scrollKey, JSON.stringify({ y: window.scrollY, shown, filter })); } catch { /* private mode */ }
    go(path);
  };

  const countLine = h("span", { class: "sub" }, names);
  const hint = h("span", { class: "pw-hint" }, icon("swipe"), t("Seret tali · ketik untuk lihat"));
  const playAll = (start = 0) => {
    const list = items.filter((m) => !m.waiting && (m.mediaUrl || m.type === "message")).reverse(); // oldest first
    if (!list.length) { toast(t("Belum ada kenangan untuk dimainkan.")); return; }
    openPlayer({ list, event, start, tone: toneOf, onAdd: uploadsOpen ? () => leave(`/${slug}/create`) : null });
  };
  const tools = h("div", { class: "pw-tools" }, h("button", { type: "button", class: "pw-play", onclick: () => playAll(0) }, h("span", { class: "pw-play-i" }, icon("play")), h("span", {}, t("Tayangan slaid"))), hint);
  const tabs = h("div", { class: "pw-tabs", role: "tablist", "aria-label": t("Tapis") });
  const tabWrap = h("div", { class: "pw-tabwrap" }, tabs);
  const banner = h("div", { class: "pw-banner" });
  const grid = h("div", { class: "pw-grid" });
  const more = h("div", { class: "pw-more", hidden: true }, t("Memuatkan lagi…"));
  const live = h("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const chip = h("button", { type: "button", class: "pw-chip", hidden: true }, icon("back"), h("span", {}));
  const matches = (key, m) => key === "all" || (key === "lane" ? m.source === "couple" : key === "photo" ? isPhoto(m) : key === "video" ? isClip(m) : key === "challenge" ? Boolean(m.prompt) : m.type === key);

  const note = (kind, iconName, title, body, action) => h("div", { class: `hh-banner ${kind}`, role: "status" }, icon(iconName), h("span", { class: "msg" }, h("strong", {}, title), body ? h("span", {}, body) : null), action || null);
  const drawBanner = () => {
    banner.replaceChildren(
      ...(!uploadsOpen ? [note("info", "lock", uploadsNotice(event).title, uploadsNotice(event).text)] : []),
      ...(earlyNote(event) ? [note("info", "clock", t("Sehari sebelum majlis"), earlyNote(event))] : []),
      ...(failed && !loaded ? [note("err", "alert", t("Tidak dapat memuatkan kenangan"), t("Semak sambungan anda."), h("button", { type: "button", class: "hh-link", onclick: () => { failed = false; drawBanner(); load(); } }, t("Cuba lagi")))] : []),
      // a failed background check is not shown: the wall that is up stays up and the next check tries again
    );
  };

  const open = (m, tile, extra = {}) => {closeDetail?.();const sheet=openMemorySheet(m, { slug, event, ...extra, onAction: (r) => { if (r?.removed) items = items.filter((x) => x.id !== m.id); draw(); }, onChange: (next) => { m.reactions = next.counts; if (next.comments !== undefined) m.commentCount = next.comments; tile?.react?.sync(next.counts, next.mine); } });closeDetail=sheet.close;return sheet;};

  // A rope holds ROW prints and is wider than the screen: drag it sideways (a finger scrolls it; a mouse drags it and lets go with momentum).
  // The prints sag with the rope and lean a little with how fast it is moving.
  const newRow = () => {
    const r = h("div", { class: "pw-row", tabindex: "0", "aria-label": t("Seret tali untuk lihat lagi") }, ropeSvg());
    let dragging = null; let vel = 0; let raf = 0; let leanT = 0; let last = 0;
    const lean = (v) => { r.style.setProperty("--lean", `${Math.max(-9, Math.min(9, -v * 0.5)).toFixed(1)}deg`); clearTimeout(leanT); leanT = setTimeout(() => r.style.setProperty("--lean", "0deg"), 140); };
    r.addEventListener("scroll", () => { const v = r.scrollLeft - last; last = r.scrollLeft; lean(v); hint.classList.add("gone"); }, { passive: true });
    r.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; cancelAnimationFrame(raf); dragging = { x: e.clientX, left: r.scrollLeft, moved: false, t: performance.now(), lx: e.clientX }; });
    r.addEventListener("pointermove", (e) => {
      if (!dragging) return; const dx = e.clientX - dragging.x;
      if (!dragging.moved && Math.abs(dx) > 5) { dragging.moved = true; r.classList.add("grab"); try { r.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
      if (!dragging.moved) return; const now = performance.now(); vel = (dragging.lx - e.clientX) / Math.max(1, now - dragging.t) * 16; dragging.lx = e.clientX; dragging.t = now; r.scrollLeft = dragging.left - dx;
    });
    const end = () => { const d = dragging; dragging = null; r.classList.remove("grab"); if (!d?.moved) return; r._block = true; setTimeout(() => { r._block = false; }, 60); const fling = () => { r.scrollLeft += vel; vel *= 0.94; if (Math.abs(vel) > 0.4) raf = requestAnimationFrame(fling); }; raf = requestAnimationFrame(fling); };
    r.addEventListener("pointerup", end); r.addEventListener("pointercancel", end);
    r.addEventListener("click", (e) => { if (r._block) { e.stopPropagation(); e.preventDefault(); } }, true);
    r.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") r.scrollBy({ left: 160, behavior: "smooth" }); else if (e.key === "ArrowLeft") r.scrollBy({ left: -160, behavior: "smooth" }); });
    return r;
  };
  const PW = 128; const GAP = 16; // a print's width and the gap between prints on the rope
  const hangRow = (r) => {
    // the rope always runs from the left edge to the right edge: at least the row's own width, longer when the prints need it
    const n = r.querySelectorAll(".pr.line").length; const need = n * (PW + GAP) + GAP + 28; const W = Math.max(need, r.clientWidth); const sag = 26;
    const off = (W - need) / 2; // a short row is centred on the rope (the row centres its prints the same way)
    const svg = r.querySelector(".pw-rope"); svg.setAttribute("width", String(W)); svg.setAttribute("viewBox", `0 0 ${W} 40`); svg.firstChild.setAttribute("d", `M0 4 Q${W / 2} ${4 + sag * 2} ${W} 4`);
    r.querySelectorAll(".pr.line").forEach((tile, k) => { const x = (off + 14 + k * (PW + GAP) + PW / 2) / W; tile.style.marginTop = `${(sag * (1 - (2 * x - 1) ** 2) * 0.98).toFixed(1)}px`; });
  };
  // Prints hang on a rope; each row sways only while it is on screen (an idle loop must not run for a hundred prints at once).
  let row = null, rowCount = 0, tiles = [];
  const ropeFit = typeof ResizeObserver === "function" ? new ResizeObserver((entries) => entries.forEach((e) => { if (e.target.isConnected) hangRow(e.target); })) : null;
  const rows = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle("live", e.isIntersecting)), { rootMargin: "120px" }) : null;
  const fill = (to) => {
    const added = [];
    for (; rendered < Math.min(to, view.length); rendered++) {
      const m = view[rendered];
      if (!row || rowCount === ROW) { row = newRow(); grid.append(row); rows?.observe(row); ropeFit?.observe(row); rowCount = 0; }
      const tile = lineTile(m, rendered, { fresh: m.fresh, lift });
      tiles[rendered] = tile; row.append(tile); rowCount++; hangRow(row); added.push(tile);
      m.fresh = false;
    }
    more.hidden = rendered >= view.length;
    dropPrints(added);
  };

  // The same manual viewer used by the public sample, with the wall's real interactions.
  let closeLift = null;
  function lift(start) {
    if (closeLift) return;
    let activeIndex = start;
    const viewer = openMemoryViewer({
      list: view, start, event, guest:true, renderCard:m=>m.waiting?{el:lineMedia(m),dispose(){}}:memoryCard(m,{event}), describe: subOf,
      renderActions: (memory, close) => {
        const react = !memory.waiting && feature(event, "reactions") !== false ? reactControl(memory, { slug }) : null;
        const comments = memory.waiting ? null : h("button", { type: "button", class: "pw-more-btn", onclick: () => { close(); open(memory, { react }); } }, icon("chat"), t("Komen"));
        const own = ownControls(memory, { slug, close, compact: true, onAction: (r) => { if (r?.edit) open(memory, null, { editFirst: true }); else { if (r?.removed) items = items.filter((x) => x.id !== memory.id); draw(); } } });
        return h("div", { class: "mv-actions" }, comments, react, own);
      },
      onChange: (_memory, index) => {
        tiles[activeIndex]?.classList.remove("lifted");
        activeIndex = index;
        if (index >= rendered) fill(index + 1);
        tiles[index]?.classList.add("lifted");
      },
      onClose: () => { tiles[activeIndex]?.classList.remove("lifted"); closeLift = null; }
    });
    closeLift = viewer?.close || null;
  }

  const promptCard = (p, idx) => {
    const mem = items.filter((m) => m.prompt === p);
    const photos = mem.filter(isPhoto).slice(0, 3);
    return h("div", { class: "cb-card" },
      h("span", { class: "n" }, String(idx + 1)),
      h("div", { class: "txt" }, h("strong", {}, p), h("span", {}, mem.length ? t("{n} kenangan", { n: mem.length }) : t("Belum ada"))),
      photos.length ? h("div", { class: "thumbs", "aria-hidden": "true" }, photos.map((m, k) => h("img", { src: m.mediaUrl, alt: "", style: `--r:${[-2, 1.5, -1][k]}deg` }))) : null,
      uploadsOpen ? h("button", { type: "button", class: "hh-link", onclick: () => leave(`/${slug}/create?prompt=${idx}`) }, t("Sertai cabaran")) : null);
  };
  const challengeIntro = () => {
    const board = challengeBoard(items, event.prompts || []);
    const n = (event.prompts || []).length;
    return [
      quizCount ? h("button", { type: "button", class: "cb-quiz", onclick: () => leave(`/${slug}/quiz`) }, h("span", {}, h("strong", {}, t("Teka Pengantin")), h("small", {}, t("{n} soalan", { n: quizCount }))), h("span", { "aria-hidden": "true" }, "›")) : null,
      h("h2", { class: "cb-h" }, t("Cabaran daripada pengantin")),
      h("p", { class: "cb-lead" }, t("Siapkan semua {n} cabaran untuk dapat lencana meterai.", { n })),
      ...event.prompts.map(promptCard),
      board.length ? h("div", { class: "cb-board" }, h("h3", {}, t("Papan Cabaran")), board.slice(0, 8).map((r, i) => h("div", { class: `brow${r.champion ? " gold" : ""}` }, h("span", { class: "rk" }, String(i + 1)), h("strong", {}, r.name), h("div", { class: "dots sm" }, Array.from({ length: n }, (_, k) => h("span", { class: k < r.done ? "dot on" : "dot" })))))) : null];
  };

  const draw = () => {
    const mine = readMine(localStorage, slug);
    const merged = mergeMine(items, mine);
    const live_ = merged.items;
    const waiting = slug === "demo" ? [] : merged.waiting.map((e) => ({ ...e, waiting: true })); // the demo shows no device receipts
    countLine.textContent = `${names} · ${t("{n} kenangan", { n: live_.length })}`;
    const list = [["all", t("Semua")], ["photo", t("Foto")], ["message", t("Ucapan")], ...(hasChallenges ? [["challenge", t("Cabaran")]] : []), ["video", t("Video")], ["voice", t("Suara")], ["lane", t("Imbas kembali")]]
      .filter(([k]) => k !== "lane" || live_.some((m) => m.source === "couple"));
    if (!list.some(([k]) => k === filter)) filter = "all";
    tabs.replaceChildren(...list.map(([key, label]) => h("button", { type: "button", role: "tab", "aria-selected": String(key === filter), class: key === filter ? "on" : "", onclick: () => { filter = key; shown = CHUNK; draw(); window.scrollTo(0, 0); } }, label)));
    requestAnimationFrame(() => { const on = tabs.querySelector(".on"); if (on) tabs.scrollLeft = on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2; });
    grid.replaceChildren(); rendered = 0; row = null; rowCount = 0; tiles = [];
    if (!loaded) {
      grid.replaceChildren(h("div", { class: "pw-row" }, ropeSvg(), ...[0, 1, 2].map((k) => h("div", { class: "pr line skeleton", "aria-hidden": "true", style: `--tilt:${TILTS[k]}deg` }))));
      view = []; more.hidden = true; return;
    }
    if (filter === "challenge") {
      view = live_.filter((m) => m.prompt);
      grid.append(h("div", { class: "pw-span" }, challengeIntro()));
    } else {
      view = [...waiting.filter((m) => matches(filter, m)), ...live_.filter((m) => matches(filter, m))];
      if (filter === "lane") grid.append(h("div", { class: "pw-span" }, h("h2", { class: "cb-h" }, t("Imbas kembali")), h("p", { class: "cb-lead" }, t("Gambar lama pilihan {names}, dari sebelum hari ini.", { names }))));
    }
    if (!view.length && filter !== "challenge") {
      const kinds = [["photo", "Foto"], ["wish", "Ucapan"], ["voice", "Suara"], ["video", "Video"]];
      const here = { all: "photo", photo: "photo", message: "wish", voice: "voice", video: "video", lane: "photo" }[filter] || "photo";
      grid.append(h("div", { class: "pw-span pw-empty" },
        h("div", { class: "pe-line", "aria-hidden": "true" }, h("i", { class: "pe-rope" }), ...kinds.map(([k], i) => h("span", { class: `pe-slot${k === here || filter === "all" ? " hot" : ""}`, style: `--i:${i}` }, icon(k === "wish" ? "pen" : k === "voice" ? "mic" : k === "video" ? "video" : "camera")))),
        h("strong", {}, filter === "all" ? t("Jadilah yang pertama") : t("Belum ada kenangan di sini.")),
        h("span", {}, filter === "all" ? t("Gambar, ucapan, nota suara dan video akan tergantung di sini.") : t("Cuba tab lain, atau jadilah yang pertama menghantarnya.")),
        null)); // the "Tambah kenangan" bar at the foot of the wall is the button
    }
    fill(shown);
  };

  /* ---------- loading, and checking for new memories every few seconds ---------- */
  const near = () => window.scrollY < 120;
  let lastTold = 0;
  const showChip = () => {
    chip.hidden = !held.length;
    chip.lastChild.textContent = t("{n} kenangan baru", { n: held.length });
    const now = Date.now(); // announced politely, at most once every 10 seconds
    if (held.length && now - lastTold > 10000) { live.textContent = t("{n} kenangan baru", { n: held.length }); lastTold = now; }
  };
  const take = (list) => { list.forEach((m) => { m.fresh = true; }); items = [...list, ...items]; };
  chip.addEventListener("click", () => { take(held); held = []; showChip(); shown = Math.max(shown, CHUNK); draw(); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });

  async function load() {
    try {
      items = await store.listMemories(slug, { status: "approved" });
      loaded = true; failed = false; refreshFailed = false;
      let restore = null;
      try { restore = JSON.parse(sessionStorage.getItem(scrollKey) || "null"); sessionStorage.removeItem(scrollKey); } catch { /* private mode */ }
      if (restore) { filter = restore.filter || "all"; shown = Math.max(CHUNK, restore.shown || CHUNK); }
      drawBanner(); draw();
      if (restore) requestAnimationFrame(() => window.scrollTo(0, restore.y || 0));
    } catch (err) { console.error(err); failed = true; drawBanner(); }
  }
  async function refresh() {
    if (!loaded || document.hidden) return;
    try {
      const fresh = (await store.recentMemories?.(slug)) ?? (await store.listMemories(slug, { status: "approved" }));
      refreshFailed = false;
      const known = new Set([...items, ...held].map((m) => m.id));
      const added = fresh.filter((m) => !known.has(m.id));
      // a memory the couple hid since: it is gone from the newest page although it is newer than the oldest one there
      const ids = new Set(fresh.map((m) => m.id));
      const oldest = fresh.length >= 30 ? fresh[fresh.length - 1].createdAt : -Infinity;
      const gone = items.filter((m) => m.createdAt >= oldest && !ids.has(m.id));
      if (gone.length) { items = items.filter((m) => !gone.includes(m)); held = held.filter((m) => !gone.includes(m)); }
      if (added.length) { if (near() && filter !== "challenge") take(added); else held = [...added, ...held]; }
      if (added.length || gone.length) draw();
      showChip(); drawBanner();
    } catch { refreshFailed = true; drawBanner(); }
  }
  load();
  const timer = setInterval(refresh, 7000);
  const visible = () => { if (!document.hidden) refresh(); };
  document.addEventListener("visibilitychange", visible);
  const watcher = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting) && rendered < view.length) { shown += CHUNK; fill(shown); } }, { rootMargin: "600px" }) : null;
  watcher?.observe(more);
  mount?.(() => { closeDetail?.();closeLift?.(); rows?.disconnect(); clearInterval(timer); document.removeEventListener("visibilitychange", visible); watcher?.disconnect(); document.querySelector(".fan")?.remove(); });
  draw();

  return h("main", { class: "page wallpage pw" },
    h("header", { class: "bar" },
      h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: () => leave(`/${slug}`) }, icon("back")),
      h("h1", {}, t("Dinding Kenangan"), countLine),
      h("button", { class: "iconbtn", "aria-label": t("Tayangan slaid"), onclick: () => playAll(0) }, icon("play"))),
    h("div", { class: "lang-row" }, langSwitch(rerender)),
    recoveryLink({ slug, go }),
    tabWrap, tools, quizCount ? h("div", { class: "pw-quizrow" }, quizCard({ event, count: quizCount, go: () => leave(`/${slug}/quiz`), compact: true })) : null, banner, chip, live, grid, more,
    uploadsOpen ? h("div", { class: "walledge" }, h("button", { class: "btn primary", onclick: () => leave(`/${slug}/create`) }, icon("camera"), t("Tambah kenangan"))) : null);
}
