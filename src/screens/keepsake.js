import { displayNames } from "../lib/names.js";
import {venuePublic} from '../lib/venue-reading.js';
import { managementTrail } from "../lib/management-trail.js";
import { managementReturnPath } from "../lib/dashboard-navigation.js";
import { h, icon,toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { toneOf } from "../lib/frames.js";
import { t, langLinks } from "../lib/i18n.js";

// Printable keepsake album: approved pictures, then every written wish. Print -> Save as PDF.
export function keepsake({ event, slug, go,mount }) {
  let alive=true;mount?.(()=>{alive=false;});
  const v3 = slug === "demo";   // the accepted redesign (spread viewer + include chips) is for the demo; real events keep the plain album
  const body = h("div", { class: `album${v3 ? " v3-ks-printonly" : ""}` });
  const viewer = h("section", { class: "v3-ks-stage no-print", "aria-label": t("Pratonton album") });
  const chips = h("div", { class: "v3-ks-chips no-print" });
  const sub = h("span", { class: "v3-t-body" });
  const inc = { pics: true, words: true, voices: true };
  let data = null, spread = 0;
  const print=h("button",{class:v3?"v3-btn v3-btn-primary":"btn primary slim",disabled:true,onclick:async()=>{print.disabled=true;try{await Promise.all([...body.querySelectorAll("img")].map(img=>img.decode()));window.print();}catch{toast(t("Gambar album belum dapat dimuatkan. Cuba lagi."));}finally{print.disabled=false;}}},icon("download"),t("Cetak / simpan PDF"));
  const load=()=>getStore().listMemories(slug, { status: "approved" }).then((rows) => {
    if(!alive)return;const all=venuePublic(rows);
    const ordered = [...all].reverse();
    const pics = ordered.filter((m) => m.type === "photo" || m.type === "strip");
    const words = ordered.filter((m) => m.type === "message" || (m.message && m.type !== "photo" && m.type !== "strip"));
    const voices = ordered.filter((m) => m.type === "voice");
    const clips = ordered.filter((m) => m.type === "video" || m.type === "boomerang");
    print.disabled=!all.length;
    data = { all, pics, words, voices, clips };
    if (v3) drawV3();
    draw();
  }).catch(()=>{if(alive)body.replaceChildren(h("p",{role:"alert"},t("Album tidak dapat dimuatkan.")),h("button",{class:"wk-btn",onclick:load},t("Cuba lagi")));});
  const draw = () => {
    if (!data) return;
    const { all } = data, pics = inc.pics ? data.pics : [], words = inc.words ? data.words : [], voices = inc.voices ? data.voices : [], clips = data.clips;
    body.replaceChildren(...[
      h("section", { class: "album-cover" },
        h("p", { class: "eyebrow" }, t("ALBUM KENANGAN")),
        h("h2", { class: "sheet-names" }, `${displayNames(event.couple.firstFull||event.couple.first, event.couple.secondFull||(event.couple.second ? event.couple.second : ""))}`),
        h("p", { class: "sheet-date" }, event.dateLabel),
        h("p", { class: "muted" }, t("{p} gambar · {w} ucapan · {v} nota suara", { p: pics.length, w: words.length, v: voices.length }) + (clips.length ? t(" · {c} video (dalam ZIP)", { c: clips.length }) : ""))),
      !all.length?h("p",{role:"status"},t("Belum ada kenangan yang diluluskan.")):null,
      pics.length ? h("section", { class: "album-pics" }, pics.map((m) => h("figure", {}, h("img", { src: m.mediaUrl, alt: "" }), m.message ? h("figcaption", {}, m.message) : null))) : null,
      words.length ? h("section", { class: "album-words" }, h("h3", { class: "serif" }, t("Ucapan tetamu")), words.map((m) => h("blockquote", { class: `tone-${toneOf(m)}` }, h("span", { class: "orn", "aria-hidden": "true" }, "“"), h("p", {}, m.message), h("cite", {}, `— ${m.name || t("Tetamu")}`)))) : null,
      voices.length ? h("section", { class: "album-words" }, h("h3", { class: "serif" }, t("Nota suara")), h("p", { class: "muted" }, voices.map((m) => m.name || t("Tetamu")).join(", "))) : null
    ].filter(Boolean));
  };
  // ----- demo only: the cover and the pages as an open book, two pages at a time (the plain .album below is what prints) -----
  const pagesOf = () => {
    const { pics, words, voices } = data, out = [];
    const names = new Set(data.all.filter((m) => m.source !== "couple" && (m.name || "").trim()).map((m) => m.name.trim().toLowerCase()));
    const couple = `${displayNames(event.couple.first, event.couple.second)}`;
    out.push(h("div", { class: "v3-ks-page v3-ks-cover" },
      h("div", { class: "v3-ks-frame", "aria-hidden": "true" }),
      h("span", { class: "v3-eyebrow" }, t("ALBUM KENANGAN")),
      h("img", { class: "v3-ks-seal", src: "/brand/seal.webp", alt: "", width: 72, height: 72 }),
      h("h2", { class: "v3-ks-names" }, couple),
      h("p", { class: "v3-ks-date" }, event.dateLabel),
      names.size ? h("p", { class: "v3-t-lead v3-ks-lead" }, t("Doa, gambar dan suara daripada {n} tetamu yang menyayangi kami.", { n: names.size })) : null));
    if (inc.pics) for (let i = 0; i < pics.length; i += 3) out.push(h("div", { class: "v3-ks-page v3-ks-pics" },
      pics.slice(i, i + 3).map((m, k) => h("figure", { class: k === 0 ? "wide" : "" }, h("img", { src: m.mediaUrl, alt: "", loading: "lazy" }), h("figcaption", {}, [m.message, m.name].filter(Boolean).join(" · "))))));
    if (inc.words) for (let i = 0; i < words.length; i += 3) out.push(h("div", { class: "v3-ks-page v3-ks-words" },
      i === 0 ? h("h3", { class: "v3-t-h3" }, t("Ucapan tetamu")) : null,
      words.slice(i, i + 3).map((m) => h("blockquote", {}, h("p", { class: "v3-serif" }, `“${m.message}”`), h("footer", {}, `— ${m.name || t("Tetamu")}`)))));
    if (inc.voices && voices.length) out.push(h("div", { class: "v3-ks-page v3-ks-words" }, h("h3", { class: "v3-t-h3" }, t("Nota suara")), h("p", { class: "v3-t-body" }, voices.map((m) => m.name || t("Tetamu")).join(", "))));
    return out;
  };
  const drawV3 = () => {
    const { pics, words, voices, clips } = data;
    const pages = pagesOf(), spreads = Math.ceil(pages.length / 2);
    spread = Math.min(spread, spreads - 1);
    const a = spread * 2, shown = pages.slice(a, a + 2);
    if (shown.length < 2) shown.push(h("div", { class: "v3-ks-page v3-ks-blank", "aria-hidden": "true" }));
    const label = shown.length && a + 1 < pages.length ? t("Halaman {a}–{b} daripada {n}", { a: a + 1, b: a + 2, n: pages.length }) : t("Halaman {a} daripada {n}", { a: a + 1, n: pages.length });
    const step = (d, name, ic) => h("button", { type: "button", class: "v3-icon-btn", "aria-label": name, disabled: spread + d < 0 || spread + d >= spreads, onclick: () => { spread += d; drawV3(); } }, icon(ic));
    sub.textContent = t("{p} gambar · {w} ucapan · {v} nota suara", { p: pics.length, w: words.length, v: voices.length }) + " · " + t("{n} halaman", { n: pages.length }) + (clips.length ? t(" · {c} video (dalam ZIP)", { c: clips.length }) : "");
    viewer.replaceChildren(h("div", { class: "v3-ks-spread" }, ...shown),
      h("div", { class: "v3-ks-pager", role: "group", "aria-label": t("Halaman album") }, step(-1, t("Halaman sebelumnya"), "back"), h("span", { role: "status" }, label), step(1, t("Halaman seterusnya"), "arrow")));
    const chip = (key, text) => h("button", { type: "button", class: "v3-chip", "aria-pressed": String(inc[key]), onclick: () => { inc[key] = !inc[key]; spread = 0; drawV3(); draw(); } }, inc[key] ? icon("check") : null, text);
    chips.replaceChildren(h("span", { class: "v3-t-body v3-ks-incl" }, t("Masukkan:")), chip("pics", t("Foto & jalur")), chip("words", t("Ucapan")), chip("voices", t("Nama nota suara")),
      h("button", { type: "button", class: "v3-chip", disabled: true, title: t("Video kekal dalam fail ZIP") }, t("Video (tidak boleh dicetak)")));
  };
  load();
  return h("main", { class: `page keepsake wk-ui wk-tool-page${v3 ? " v3-ks" : ""}` },
    managementTrail({ slug, go, current: t("Album kenangan"), tab: new URLSearchParams(location.search).get("returnTab") || (new URLSearchParams(location.search).has("setup") ? "persediaan" : "ringkasan") }),
    v3 ? h("header", { class: "v3-ks-head no-print" },
      h("div", { class: "v3-ks-title" }, h("h1", {}, t("Album kenangan")), sub),
      h("div", { class: "v3-ks-actions" }, h("span", { class: "v3-t-meta v3-ks-lang" }, t("Bahasa album")), langLinks(), print)) : null,
    v3 ? viewer : null, v3 ? chips : null,
    v3 ? null : h("header", { class: "bar no-print" },
      h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: () => go(managementReturnPath(slug, { returnTo: new URLSearchParams(location.search).get("returnTo"), returnTab: new URLSearchParams(location.search).get("returnTab"), setup: new URLSearchParams(location.search).has("setup") })) }, icon("back")),
      h("h1", { class: "serif" }, t("Album kenangan")),
      langLinks(),
      print),
    body
  );
}
