import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { feature } from "../lib/events.js";
import { shareOrSave, fetchBlob } from "../lib/share.js";
import { clipExt } from "../lib/media.js";
import { REACTIONS, totalReactions } from "../lib/reactions.js";
import { toneOf, messageCard, storyCard } from "../lib/frames.js";
import { t, langSwitch } from "../lib/i18n.js";
import { challengeBoard } from "../lib/challenges.js";
import { captionOverlay } from "../lib/captions.js";
import { storyVideo, canStoryVideo } from "../lib/story-video.js";

const FILTERS = (event) => [["all", t("Semua")], ["photo", t("Foto")], ["message", t("Ucapan")], ["video", t("Video")], ["voice", t("Suara")], ["lane", t("Imbas kembali")],
  ...(feature(event, "prompts") && event.prompts?.length ? [["challenge", t("Cabaran")]] : [])];

// opts.react: { slug, event } shows emoji reactions, comments and a save/share button under the memory.
// opts.moderate: the couple's dashboard shows a delete button on every comment.
export function memoryCard(m, { small = false, actions = [], react = null, moderate = false, champions = null } = {}) {
  const cls = `memory ${m.type}${small ? " small" : ""}${m.type === "message" ? ` tone-${toneOf(m)}` : ""}`;
  let body;
  if (m.type === "photo" || m.type === "strip") {
    body = [h("img", { src: m.mediaUrl, alt: m.message || t("Kenangan"), loading: "lazy" }), m.message && !small ? h("p", { class: "cap" }, m.message) : null];
  } else if (m.type === "video" || m.type === "boomerang") {
    // boomerang: a looping muted clip; video: poster frame + controls (preload metadata keeps the wall light)
    const video = m.type === "boomerang"
      ? h("video", { src: m.mediaUrl, autoplay: true, loop: true, muted: true, playsinline: true, preload: "metadata" })
      : h("video", { src: m.mediaUrl, controls: !small, muted: small, playsinline: true, preload: "metadata" });
    body = [m.captions && !small ? h("div", { class: "vwrap" }, video, captionOverlay(video, m.captions)) : video,
      m.message && !small ? h("p", { class: "cap" }, m.message) : null];
  } else if (m.type === "voice") {
    body = [h("p", { class: "from" }, icon("mic"), `${t("Nota suara")} · ${m.name || t("Tetamu")}`), h("audio", { controls: true, preload: "none", src: m.mediaUrl })];
  } else {
    body = [small ? null : h("span", { class: "orn", "aria-hidden": "true" }, "❝"), h("p", { class: "msg serif" }, `“${m.message}”`), h("p", { class: "from" }, `— ${m.name || t("Tetamu")}`)];
  }
  const champ = champions && m.prompt && champions.has((m.name || "").trim().toLowerCase());
  const tags = [m.source === "couple" ? h("span", { class: "tag-pill" }, t("Imbas kembali")) : null, champ ? h("span", { class: "tag-pill gold" }, `🏅 ${t("Juara cabaran")}`) : null, m.prompt && !small ? h("span", { class: "tag-pill" }, m.prompt) : null].filter(Boolean);
  const bits = [];
  let thread = null;
  if (react && feature(react.event, "reactions")) bits.push(...reactionBar(m, react.slug));
  if (react && feature(react.event, "comments") !== false && !small) {
    thread = commentThread(m, react.slug, moderate);
    bits.push(thread.toggle);
  } else if (moderate && !small && getStore().listComments) {
    thread = commentThread(m, react?.slug || m.slug, true);
    bits.push(thread.toggle);
  }
  if (react && feature(react.event, "share") && (m.type === "photo" || m.type === "strip" || m.type === "message" || ((m.type === "video" || m.type === "boomerang") && canStoryVideo()))) {
    bits.push(h("button", { class: "heart", "aria-label": t("Kongsi ke Story"), onclick: async (e) => {
      const btn = e.currentTarget; btn.disabled = true;
      try {
        if (m.type === "video" || m.type === "boomerang") {
          toast(t("Menyediakan video Story… ia sepanjang klip."));
          const out = await storyVideo({ event: react.event, clip: await fetchBlob(m.mediaUrl), type: m.type, from: m.name, captions: m.captions });
          await shareOrSave(out.blob, `story.${out.ext}`, react.event.hashtag || "");
          btn.disabled = false;
          return;
        }
        const image = m.type === "message" ? await messageCard({ event: react.event, name: m.name, message: m.message, tone: toneOf(m) }) : await fetchBlob(m.mediaUrl);
        shareOrSave(await storyCard({ event: react.event, image, from: m.name }), "story.jpg", react.event.hashtag || "");
      } catch (err) { console.error(err); toast(t("Kad Story tidak dapat disediakan.")); }
      btn.disabled = false;
    } }, "📲"));
  }
  if (react && feature(react.event, "share") && (m.type === "photo" || m.type === "strip" || m.type === "video" || m.type === "boomerang")) {
    bits.push(h("button", { class: "heart", "aria-label": t("Simpan atau kongsi"), onclick: async () => { const blob = await fetchBlob(m.mediaUrl); shareOrSave(blob, `kenangan-${m.id.slice(0, 6)}.${blob.type.startsWith("video/") ? clipExt(blob) : "jpg"}`, react.event.hashtag || ""); } }, icon("download")));
  }
  return h("article", { class: cls }, body, tags.length ? h("div", { class: "tags" }, tags) : null, bits.length ? h("div", { class: "react" }, bits) : null, thread?.panel, actions.length ? h("div", { class: "actions" }, actions) : null);
}

// Emoji reactions: a count pill per emoji used, plus one button that opens the picker (one reaction per device).
function reactionBar(m, slug) {
  const store = getStore();
  let counts = { ...(m.reactions || {}) };
  let mine = store.myReaction?.(slug, m.id) || null;
  const pills = h("span", { class: "pills" });
  const picker = h("div", { class: "picker", hidden: true });
  const open = h("button", { class: `heart${mine ? " on" : ""}`, "aria-label": t("Beri reaksi"), "aria-expanded": "false" });
  const draw = () => {
    pills.replaceChildren(...REACTIONS.filter((e) => counts[e]).map((e) => h("span", { class: `pill${mine === e ? " me" : ""}` }, `${e} ${counts[e]}`)));
    open.className = `heart${mine ? " on" : ""}`;
    open.textContent = mine || "☺";
    picker.replaceChildren(...REACTIONS.map((e) => h("button", { class: mine === e ? "on" : "", "aria-label": e, onclick: async () => {
      picker.hidden = true; open.setAttribute("aria-expanded", "false");
      const r = await store.react(slug, m.id, e);
      counts = r.reactions; mine = r.mine; m.reactions = counts; m.hearts = totalReactions(counts);
      draw();
    } }, e)));
  };
  open.addEventListener("click", () => { picker.hidden = !picker.hidden; open.setAttribute("aria-expanded", String(!picker.hidden)); });
  draw();
  return [open, pills, picker];
}

// Comments: loaded when the guest opens them. Name is remembered on this phone. The couple can delete any comment.
function commentThread(m, slug, moderate) {
  const store = getStore();
  const list = h("ul", { class: "comments" });
  const toggle = h("button", { class: "heart", "aria-expanded": "false", "aria-label": t("Komen") }, "💬");
  const panel = h("div", { class: "thread", hidden: true });
  let loaded = false;
  const render = (items) => {
    toggle.textContent = items.length ? `💬 ${items.length}` : "💬";
    list.replaceChildren(...(items.length ? items : [null]).map((c) => c ? h("li", {},
      h("strong", {}, c.name || t("Tetamu")), " ", c.text,
      moderate ? h("button", { class: "x", "aria-label": t("Padam komen"), onclick: async () => { await store.removeComment(slug, m.id, c.id); load(); } }, "×") : null)
      : h("li", { class: "muted" }, t("Belum ada komen."))));
  };
  const load = async () => { try { render(await store.listComments(slug, m.id)); } catch (err) { console.error(err); list.replaceChildren(h("li", { class: "muted" }, t("Komen tidak dapat dimuatkan."))); } };
  const remembered = (() => { try { return localStorage.getItem("kenang-name") || ""; } catch { return ""; } })();
  const name = h("input", { type: "text", maxlength: 40, placeholder: t("Nama anda"), value: remembered, "aria-label": t("Nama anda") });
  const text = h("input", { type: "text", maxlength: 200, placeholder: t("Tulis komen…"), "aria-label": t("Tulis komen…") });
  const send = h("button", { class: "btn primary slim", onclick: async () => {
    if (!text.value.trim() || !name.value.trim()) { toast(t("Isi nama dan komen.")); return; }
    send.disabled = true;
    try {
      await store.addComment(slug, m.id, { name: name.value.trim(), text: text.value.trim() });
      try { localStorage.setItem("kenang-name", name.value.trim()); } catch { /* private mode */ }
      text.value = ""; await load();
    } catch (err) { console.error(err); toast(t("Komen tidak dapat dihantar.")); }
    send.disabled = false;
  } }, t("Hantar"));
  panel.append(list, moderate ? null : h("div", { class: "cform" }, name, text, send));
  toggle.addEventListener("click", () => {
    panel.hidden = !panel.hidden; toggle.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden && !loaded) { loaded = true; load(); }
  });
  return { toggle, panel };
}

export function wall({ event, slug, go, rerender }) {
  let filter = "all";
  const grid = h("div", { class: "wall" });
  const tabs = h("nav", { class: "tabs", "aria-label": t("Tapis") });
  let items = [];

  const draw = () => {
    tabs.replaceChildren(...FILTERS(event).map(([key, label]) =>
      h("button", { class: key === filter ? "on" : "", onclick: () => { filter = key; draw(); } }, label)));
    const board = challengeBoard(items, event.prompts || []);
    const champions = new Set(board.filter((r) => r.champion).map((r) => r.name.toLowerCase()));
    if (filter === "challenge") {
      const n = (event.prompts || []).length;
      grid.replaceChildren(
        h("section", { class: "board full" },
          h("h2", { class: "serif" }, t("Papan Cabaran")),
          h("p", { class: "muted" }, t("Siapkan semua {n} cabaran untuk dapat lencana 🏅", { n })),
          board.length
            ? h("ol", {}, board.slice(0, 8).map((r, i) => h("li", { class: r.champion ? "gold" : "" }, h("span", { class: "rk" }, String(i + 1)), h("strong", {}, `${r.champion ? "🏅 " : ""}${r.name}`), h("span", {}, t("{done}/{n} cabaran", { done: r.done, n })))))
            : h("p", { class: "muted" }, t("Belum ada yang menyiapkan cabaran. Jadilah yang pertama!"))),
        ...items.filter((m) => m.prompt).map((m) => memoryCard(m, { react: { slug, event }, champions })));
      return;
    }
    const shown = items.filter((m) => filter === "all" || (filter === "lane" ? m.source === "couple" : filter === "photo" ? m.type === "photo" || m.type === "strip" : filter === "video" ? m.type === "video" || m.type === "boomerang" : m.type === filter));
    grid.replaceChildren(...(shown.length ? shown.map((m) => memoryCard(m, { react: { slug, event }, champions })) : [h("p", { class: "muted" }, t("Belum ada kenangan di sini."))]));
  };

  getStore().listMemories(slug, { status: "approved" }).then((list) => { items = list; draw(); });
  draw();

  return h("main", { class: "page wallpage" },
    h("header", { class: "bar" },
      h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: () => go(`/${slug}`) }, icon("back")),
      h("h1", { class: "serif" }, t("Dinding Kenangan")),
      feature(event, "slideshow") ? h("button", { class: "iconbtn", "aria-label": t("Mod persembahan"), onclick: () => go(`/${slug}/slideshow`) }, icon("play")) : null,
      h("button", { class: "btn primary slim", onclick: () => go(`/${slug}/create`) }, icon("camera"), t("Tambah"))
    ),
    h("div", { class: "lang-row" }, langSwitch(rerender)),
    h("p", { class: "muted center" }, `${event.couple.first} & ${event.couple.second} · ${event.dateLabel}`),
    tabs,
    grid
  );
}
