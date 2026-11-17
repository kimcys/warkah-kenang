// "Satu warkah untuk setiap majlis": the home page section that shows Warkah Kenang is for every kind of event, not only weddings.
// Pick a kind of event and a palette; a phone shows the guest page as a guest really sees it after opening the warkah: the same cover,
// buttons and "recent" prints. Only the words and the colours change, which is exactly what the product does (the layout never changes
// per event or culture).
// Marketing presentation only: nothing here is saved, and it never touches an event's settings.
import { h, icon } from "./dom.js";
import { t, getLang } from "./i18n.js";
import { drawnCover } from "./drawn-cover.js";
import { print } from "./guest-print.js";
import { marketingHeading } from "./marketing-sections.js";
import { sitePhoto } from "./site-photos.js";
import occasionPhotos from "./occasion-photos.json";
import { themeVars } from "./events.js";
import { THEME_LABELS, THEME_PRESETS } from "./themes.js";
import { EVENT_KINDS, kindInfo } from "../../shared/event-kinds.ts";
import { ampNames, displayNames } from "./names.js";

/** One example per kind: a made-up event (names, title, date, greeting) and two wishes from its guests. Names vary across kinds on purpose. */
const BASE = "/marketing-media/";

const SAMPLES = () => ({
  wedding: { hashtag: "#AimanAlyana", voice: "Aina", title: t("Majlis Resepsi"), names: ["Aiman", "Alyana"], date: "20.06.2027", greeting: t("Tinggalkan sepatah doa atau sekeping gambar untuk kami simpan."),
    wishes: [["Mak Long", t("Semoga bahagia hingga ke Jannah.")], ["Danish", t("Tahniah! Majlis paling meriah tahun ini.")]] },
  birthday: { hashtag: "#DelishaSetahun", voice: "Kak Yin", title: t("Hari Jadi Pertama"), names: ["Delisha"], date: "14.03.2027", greeting: t("Terima kasih kerana meraikan bersama. Tinggalkan ucapan atau gambar!"),
    wishes: [["Siew Wen", t("Selamat hari jadi! Semoga tahun ini lebih ceria.")], ["Arif", t("Tahniah! Comelnya si kecil.")]] },
  open_house: { hashtag: "#RayaRahman", voice: "Uncle Muthu", title: t("Rumah Terbuka Aidilfitri"), names: ["Keluarga Rahman"], date: "08.04.2026", greeting: t("Selamat datang ke rumah kami. Kongsi gambar kegemaran anda hari ini."),
    wishes: [["Mei Ling", t("Terima kasih atas jamuan yang hebat!")], ["Kevin", t("Selamat Hari Raya! Rumah paling meriah.")]] },
  corporate: { hashtag: "#JamuanTahunan", voice: "Encik Lim", title: t("Jamuan Tahunan Syarikat"), names: ["Syarikat Contoh"], date: "05.12.2026", greeting: t("Terima kasih atas setahun yang luar biasa. Kongsi detik hari ini."),
    wishes: [["Farah", t("Makanan hari ini memang terbaik!")], ["Jason", t("Bangga menjadi sebahagian daripada pasukan ini.")]] },
  thanksgiving: { hashtag: "#SyukurKeluargaHakim", voice: "Tok Wan", title: t("Majlis Kesyukuran"), names: ["Keluarga Hakim"], date: "17.01.2027", greeting: t("Terima kasih kerana sudi hadir dan meraikan bersama kami."),
    wishes: [["Mak Su", t("Semoga keluarga ini sentiasa diberkati.")], ["Ravi", t("Terima kasih atas kuih yang sedap!")]] },
  other: { hashtag: "#Reunion2006", voice: "Cikgu Rosnah", title: t("Reunion Kelas 2006"), names: ["Kelas 5 Sains"], date: "22.08.2026", greeting: t("Dua puluh tahun kemudian. Kongsi gambar dulu dan kini!"),
    wishes: [["Nurul", t("Rindu zaman sekolah!")], ["Ravi", t("Jumpa lagi tahun depan, semua.")]] }
});


/** The cover photo for a kind other than a wedding (made by scripts/occasion-photos.py), or null: that kind then shows the drawn cover. */
function occasionPhoto(kind) {
  const m = occasionPhotos[kind];
  if (!m) return null;
  const big = m.sizes[m.sizes.length - 1];
  return { src: BASE + big.file, srcset: m.sizes.map((s) => `${BASE}${s.file} ${s.w}w`).join(", ") };
}

// Session-only, so a language switch keeps what the visitor picked.
export const occasionState = { kind: "wedding", palette: "royal-gold" };

/** A row of options with radio semantics: arrow keys move and select, Home and End jump, one tab stop for the group. */
function radioRow({ label, className, items, selected, onSelect }) {
  const row = h("div", { class: className, role: "radiogroup", "aria-label": label });
  const buttons = items.map(({ id, content }) => h("button", { type: "button", class: "mk-tab", role: "radio", "aria-checked": String(id === selected), tabindex: id === selected ? "0" : "-1", "data-id": id,
    onclick: () => onSelect(id) }, ...content));
  row.addEventListener("keydown", (e) => {
    const at = buttons.indexOf(document.activeElement);
    if (at < 0) return;
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: buttons.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = buttons[(to + buttons.length) % buttons.length];
    next.focus(); onSelect(next.dataset.id);
  });
  row.append(...buttons);
  return row;
}

export function everyOccasion({ state = occasionState } = {}) {
  const lang = getLang() === "en" ? "en" : "ms";
  const el = h("section", { id: "occasions", class: "wk-ui mk-section mk-occasions dwrap", "data-sec": "occasions" });
  const controls = h("div", { class: "mk-occ-controls" });
  const phone = h("div", { class: "mk-occ-phone" });
  // The caption under the phone says which example is shown; it is also what a screen reader hears when the choice changes.
  const caption = h("p", { class: "mk-occ-caption", "aria-live": "polite" });
  const palettes = Object.keys(THEME_PRESETS);

  function draw(focusId) {
    const info = kindInfo(state.kind);
    const sample = SAMPLES()[info.id];
    const [first, second = ""] = sample.names;
    const names = displayNames(first, second);

    const kinds = radioRow({ label: t("Jenis majlis"), className: "mk-occ-kinds", selected: info.id,
      items: EVENT_KINDS.map((id) => ({ id, content: [kindInfo(id).label[lang]] })),
      onSelect: (id) => { if (id !== state.kind) { state.kind = id; draw(`kind:${id}`); } } });
    const swatches = radioRow({ label: t("Palet warna"), className: "mk-occ-swatches", selected: state.palette,
      items: palettes.map((id) => {
        const p = THEME_PRESETS[id];
        return { id, content: [h("span", { class: "mk-occ-dots", "aria-hidden": "true" }, ...[p.ink, p.accent, p.soft].map((c) => h("i", { style: `background:${c}` }))), h("span", {}, t(THEME_LABELS[id] || id))] };
      }),
      onSelect: (id) => { if (id !== state.palette) { state.palette = id; draw(`palette:${id}`); } } });

    controls.replaceChildren(
      h("p", { class: "mk-occ-label" }, t("Jenis majlis")), kinds,
      h("p", { class: "mk-occ-label" }, t("Warna")), swatches,
      h("p", { class: "mk-occ-note" }, icon("check"), h("span", {}, t("Reka letak sama untuk setiap majlis. Anda pilih warnanya."))));

    // The phone: the guest page exactly as a guest sees it after opening the warkah (the same gl-* page, cover, buttons and "recent" prints),
    // with this example's words, in the chosen palette. Each kind shows a real photo of that kind of event as the cover; "other" shows the
    // cover drawn in the palette's colours, which is what a host without a photo of their own gets.
    const theme = THEME_PRESETS[state.palette];
    const photo = info.id === "wedding" ? sitePhoto("sofa-kiss") : occasionPhoto(info.id);
    const screen = h("div", { class: "mk-occ-screen", "aria-hidden": "true" });
    for (const [prop, value] of Object.entries(themeVars(theme))) screen.style.setProperty(prop, value);
    const recent = info.id === "wedding"
      ? [{ type: "photo", slot: "pelamin-wide", name: sample.wishes[0][0] }, { type: "message", message: sample.wishes[1][1], name: sample.wishes[1][0] }, { type: "photo", slot: "park-sitting", name: "Aina" }]
      : [{ type: "message", message: sample.wishes[0][1], name: sample.wishes[0][0] }, { type: "voice", name: sample.voice }, { type: "message", message: sample.wishes[1][1], name: sample.wishes[1][0] }];
    const prints = recent.map((m, n) => print({ ...m, id: `occ-${info.id}-${n}`, sample: true, ...(m.slot ? { mediaUrl: sitePhoto(m.slot)?.src } : {}) }));
    screen.append(h("div", { class: "gl gl-photo mk-occ-page" },
      h("header", { class: "gl-hero" },
        h("img", { class: "gl-hero-img", src: photo ? photo.src : drawnCover(theme), srcset: photo?.srcset || null, sizes: "340px", alt: "" }),
        h("div", { class: "gl-hero-shade" }),
        h("div", { class: "gl-hero-text" }, h("span", { class: "eb" }, `${sample.title} · ${sample.date}`), h("span", { class: "nm" }, ...ampNames(first, second)), h("span", { class: "tg" }, sample.hashtag))),
      h("div", { class: "gl-body gl-body2" },
        h("p", { class: "gl-line" }, sample.greeting),
        h("span", { class: "btn primary gl-cta" }, icon("camera"), t("Cipta kenangan")),
        h("span", { class: "btn light gl-browse" }, icon("images"), t("Lihat kenangan tetamu")),
        h("div", { class: "gl-sec" }, h("div", { class: "gl-sec-head" }, h("h2", {}, t("Kenangan terbaru"))), h("div", { class: "gl-prints" }, ...prints)))));
    caption.textContent = t("Contoh halaman tetamu: {title}, {names}.", { title: sample.title, names });
    phone.replaceChildren(h("div", { class: "mk-occ-bezel" }, screen), caption);

    if (focusId) {
      const [group, id] = focusId.split(":");
      el.querySelector(`.${group === "kind" ? "mk-occ-kinds" : "mk-occ-swatches"} [data-id="${id}"]`)?.focus({ preventScroll: true });
    }
  }

  el.append(
    marketingHeading("Untuk setiap majlis", "Satu warkah untuk setiap majlis.", "Perkahwinan, hari jadi, rumah terbuka, majlis korporat, kesyukuran dan banyak lagi. Tetamu mengimbas kod QR yang sama dan meninggalkan kenangan."),
    h("div", { class: "mk-occ-layout" }, controls, phone));
  draw();
  return { el, cleanup: () => {} };
}
