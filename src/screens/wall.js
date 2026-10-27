import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { feature } from "../lib/events.js";
import { shareOrSave, fetchBlob } from "../lib/share.js";
import { clipExt } from "../lib/media.js";
import { REACTIONS, LEGACY_REACTIONS, totalReactions } from "../lib/reactions.js";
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

const isPhoto = (m) => m.type === "photo" || m.type === "strip";
const isClip = (m) => m.type === "video" || m.type === "boomerang";
const initials = (name) => (name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "?";
const topEmoji = (counts = {}) => [...REACTIONS, ...LEGACY_REACTIONS].filter((e) => counts[e]).sort((a, b) => counts[b] - counts[a])[0];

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

/* ---------- one memory on the wall ---------- */
// opts.react: { slug, event } adds the reaction / comment / share row. opts.champions: Set of guest names with the badge.
export function memoryCard(m, { small = false, react = null, champions = null } = {}) {
  let body;
  if (isPhoto(m)) {
    body = [h("img", { src: m.mediaUrl, alt: m.message || t("Kenangan"), loading: "lazy" }), m.message && !small ? h("p", { class: "cap" }, m.message) : null];
  } else if (isClip(m)) {
    const video = m.type === "boomerang"
      ? h("video", { src: m.mediaUrl, autoplay: true, loop: true, muted: true, playsinline: true, preload: "metadata" })
      : h("video", { src: m.mediaUrl, controls: !small, muted: small, playsinline: true, preload: "metadata" });
    body = [h("div", { class: "vwrap" }, video, m.captions && !small ? captionOverlay(video, m.captions) : null), m.message && !small ? h("p", { class: "cap" }, m.message) : null];
  } else if (m.type === "voice") {
    body = [voiceRow(m)];
  } else {
    body = [h("div", { class: "wishcard" }, h("span", { class: "orn", "aria-hidden": "true" }, "“"), h("p", { class: "msg" }, m.message))];
  }
  const champ = champions && m.prompt && champions.has((m.name || "").trim().toLowerCase());
  const tag = m.source === "couple" ? t("Imbas kembali") : m.prompt && !small ? m.prompt : "";
  const foot = !small ? h("div", { class: "cfoot" },
    h("div", { class: "who" }, h("strong", {}, m.name || t("Tetamu")), h("span", {}, ago(m.createdAt))),
    tag || champ ? h("div", { class: "tags" }, tag ? h("span", { class: "tag" }, tag) : null, champ ? h("span", { class: "tag gold" }, `🏅 ${t("Juara cabaran")}`) : null) : null,
    react ? reactRow(m, react) : null) : null;
  return h("article", { class: `memory ${m.type}${small ? " small" : ""}${m.type === "message" ? ` tone-${toneOf(m)}` : ""}` }, body, foot);
}

// voice note: a play button, a little waveform that fills as it plays, and the length
function voiceRow(m) {
  const audio = h("audio", { src: m.mediaUrl, preload: "none" });
  const bars = [8, 14, 20, 12, 22, 16, 10, 18, 24, 14, 8, 12, 18, 10, 6, 8].map((v) => h("i", { style: `height:${v}px` }));
  const len = h("span", { class: "dur" }, "");
  const btn = h("button", { class: "playbtn", "aria-label": t("Main"), onclick: () => (audio.paused ? audio.play() : audio.pause()) }, icon("play"));
  audio.addEventListener("play", () => btn.replaceChildren(icon("stop")));
  audio.addEventListener("pause", () => btn.replaceChildren(icon("play")));
  audio.addEventListener("ended", () => { btn.replaceChildren(icon("play")); bars.forEach((b) => b.classList.remove("on")); });
  audio.addEventListener("loadedmetadata", () => { if (isFinite(audio.duration)) len.textContent = `0:${String(Math.round(audio.duration)).padStart(2, "0")}`; });
  audio.addEventListener("timeupdate", () => { const n = Math.floor((audio.currentTime / (audio.duration || 1)) * bars.length); bars.forEach((b, i) => b.classList.toggle("on", i < n)); });
  return h("div", { class: "voice" }, btn, h("div", { class: "vbars" }, bars), len, audio);
}

// the reaction pill and the comment pill both open the sheet; the share icon makes a Story
function reactRow(m, { slug, event }) {
  const store = getStore();
  let counts = { ...(m.reactions || {}) };
  let mine = store.myReaction?.(slug, m.id) || null;
  let comments = m.commentCount;
  const pill = h("button", { class: "rpill" });
  const cpill = h("button", { class: "cpill", "aria-label": t("Komen") });
  const drawPills = () => {
    const total = totalReactions(counts);
    pill.className = `rpill${mine ? " mine" : ""}`;
    pill.replaceChildren(h("span", {}, mine || topEmoji(counts) || "♡"), String(total));
    pill.setAttribute("aria-label", t("Beri reaksi"));
    cpill.replaceChildren(icon("chat"), comments === undefined ? "" : String(comments));
  };
  const open = () => openMemorySheet(m, { slug, event, onChange: (next) => { counts = next.counts; mine = next.mine; if (next.comments !== undefined) comments = next.comments; m.reactions = counts; m.hearts = totalReactions(counts); drawPills(); } });
  pill.addEventListener("click", open);
  cpill.addEventListener("click", open);
  drawPills();
  const row = h("div", { class: "rrow" }, feature(event, "reactions") ? pill : null, feature(event, "comments") !== false ? cpill : null);
  if (canStory(m, event)) {
    row.append(h("button", { class: "shbtn", "aria-label": t("Kongsi ke Story"), onclick: async (e) => {
      const btn = e.currentTarget; btn.disabled = true;
      try { await shareStory(m, event); } catch (err) { console.error(err); toast(t("Kad Story tidak dapat disediakan.")); }
      btn.disabled = false;
    } }, icon("share")));
  }
  return row;
}

/* ---------- sheet: reactions, comments, save ---------- */
// moderate: the couple sees a delete button on each comment and no comment form.
/** The memory itself, for the couple's detail sheet: the picture, the clip, the voice note or the wish on its paper. */
function moderationPreview(m) {
  const wrap = (...kids) => h("div", { class: "sheet-media" }, ...kids);
  if (isPhoto(m)) return wrap(h("img", { src: m.mediaUrl, alt: "" }), m.message ? h("p", { class: "sheet-caption" }, m.message) : null);
  if (isClip(m)) return wrap(h("video", { src: m.mediaUrl, controls: true, playsinline: true, preload: "metadata" }), m.message ? h("p", { class: "sheet-caption" }, m.message) : null);
  if (m.type === "voice") return wrap(h("audio", { src: m.mediaUrl, controls: true, preload: "metadata" }));
  return wrap(h("blockquote", { class: `sheet-wish tone-${toneOf(m)}` }, `“${m.message || ""}”`));
}

const MOD = { approve: [t("Luluskan"), t("Diluluskan"), "approved"], reject: [t("Tolak"), t("Ditolak"), "rejected"], hide: [t("Sembunyikan"), t("Disembunyikan"), "rejected"] };

export function openMemorySheet(m, { slug, event, moderate = false, onChange = () => {}, onAction = () => {} }) {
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
  // what the couple can do with it, by where it stands: approve, hide or delete without leaving the sheet
  const act = (key) => h("button", { class: `btn slim ${key === "approve" ? "primary" : "light"}`, onclick: async (e) => {
    const [, done, status] = MOD[key];
    e.currentTarget.disabled = true;
    try { await store.setStatus(slug, m.id, status); toast(done); sheet.close(); onAction(); } catch (err) { console.error(err); toast(t("Tidak dapat menukar. Cuba lagi.")); e.currentTarget.disabled = false; }
  } }, MOD[key][0]);
  const del = () => h("button", { class: "btn slim light danger", onclick: async () => {
    if (!(await confirmDialog({ title: t("Padam kenangan ini?"), text: t("Ia akan dipadam untuk selama-lamanya, bersama komen dan reaksinya."), confirmLabel: t("Padam"), danger: true }))) return;
    try { await store.removeMemory(slug, m.id); toast(t("Dipadam")); sheet.close(); onAction(); } catch (err) { console.error(err); toast(t("Tidak dapat memadam. Cuba lagi.")); }
  } }, t("Padam"));
  const actions = moderate ? h("div", { class: "btnrow sheet-actions" }, moderationActions(m.status).map((key) => (key === "delete" ? del() : act(key)))) : null;
  const sheet = openSheet(h("div", { class: "sheet-body" },
    moderate ? moderationPreview(m) : null,
    h("div", { class: "sheet-title" }, title, live ? total : null),
    actions,
    live ? grid : null, live ? h("div", { class: "sep" }) : null, list,
    moderate ? null : h("div", { class: "cform" }, h("div", { class: "cfields" }, name, text), send),
    raw));
  drawReactions();
  load();
  return sheet;
}

/* ---------- the wall ---------- */
export function wall({ event, slug, go, rerender }) {
  let filter = "all";
  const grid = h("div", { class: "wall" });
  const tabs = h("nav", { class: "tabs", "aria-label": t("Tapis") });
  const tabWrap = h("div", { class: "tabwrap" }, tabs);
  const edge = () => tabWrap.classList.toggle("end", tabs.scrollLeft + tabs.clientWidth >= tabs.scrollWidth - 4);
  tabs.addEventListener("scroll", edge, { passive: true });
  const sub = h("span", { class: "sub" }, `${event.couple.first} & ${event.couple.second}`);
  let items = [];
  const hasChallenges = feature(event, "prompts") && event.prompts?.length;

  const matches = (key, m) => key === "all" || (key === "lane" ? m.source === "couple" : key === "photo" ? isPhoto(m) : key === "video" ? isClip(m) : key === "challenge" ? Boolean(m.prompt) : m.type === key);
  const draw = () => {
    const list = [["all", t("Semua")], ["photo", t("Foto")], ["message", t("Ucapan")], ...(hasChallenges ? [["challenge", t("Cabaran")]] : []), ["video", t("Video")], ["voice", t("Suara")], ["lane", t("Imbas kembali")]]
      .filter(([k]) => k !== "lane" || items.some((m) => m.source === "couple"));
    sub.textContent = `${event.couple.first} & ${event.couple.second} · ${t("{n} kenangan", { n: items.length })}`;
    tabs.replaceChildren(...list.map(([key, label]) => h("button", { class: `${key === filter ? "on" : ""}${key === "challenge" ? " gold" : ""}`, onclick: () => { filter = key; draw(); } },
      label, h("small", {}, String(items.filter((m) => matches(key, m)).length)))));
    // the tab row scrolls sideways: bring the chosen tab into view, and show the fade only while there is more to the right
    requestAnimationFrame(() => { const on = tabs.querySelector(".on"); if (on) tabs.scrollLeft = on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2; edge(); });
    const board = challengeBoard(items, event.prompts || []);
    const champions = new Set(board.filter((r) => r.champion).map((r) => r.name.toLowerCase()));
    const card = (m) => memoryCard(m, { react: { slug, event }, champions });
    if (filter === "challenge") {
      const n = (event.prompts || []).length;
      grid.replaceChildren(
        h("section", { class: "board" },
          h("p", { class: "eyebrow" }, t("Tab Cabaran")), h("h2", {}, t("Papan Cabaran")),
          h("p", { class: "lead" }, t("Siapkan semua {n} cabaran untuk dapat lencana meterai.", { n })),
          board.length
            ? h("div", { class: "rows" }, board.slice(0, 8).map((r, i) => h("div", { class: `brow${r.champion ? " gold" : ""}` }, h("span", { class: "rk" }, String(i + 1)), h("strong", {}, r.name), h("div", { class: "dots sm" }, Array.from({ length: n }, (_, k) => h("span", { class: k < r.done ? "dot on" : "dot" }))))))
            : h("p", { class: "muted" }, t("Belum ada yang menyiapkan cabaran. Jadilah yang pertama!"))),
        ...items.filter((m) => m.prompt).map(card));
      return;
    }
    const shown = items.filter((m) => matches(filter, m));
    grid.replaceChildren(...(shown.length ? shown.map(card) : [h("p", { class: "muted empty" }, t("Belum ada kenangan di sini."))]));
  };

  getStore().listMemories(slug, { status: "approved" }).then((list) => { items = list; draw(); });
  draw();

  return h("main", { class: "page wallpage" },
    h("header", { class: "bar" },
      h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: () => go(`/${slug}`) }, icon("back")),
      h("h1", {}, t("Dinding Kenangan"), sub),
      feature(event, "slideshow") ? h("button", { class: "iconbtn", "aria-label": t("Mod persembahan"), onclick: () => go(`/${slug}/slideshow`) }, icon("play")) : null),
    h("div", { class: "lang-row" }, langSwitch(rerender)),
    tabWrap,
    grid,
    h("div", { class: "walledge" }, h("button", { class: "btn primary", onclick: () => go(`/${slug}/create`) }, icon("camera"), t("Tambah kenangan")))
  );
}
