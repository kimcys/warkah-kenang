// The v2 review board at /papan: every icon at its sizes on cream and on maroon, each motion rule you can try, and every sound you can hear.
// It is an internal page (not linked, not indexed) for signing off the shared pieces before the screens use them.
import { h, icon, toast } from "../lib/dom.js";
import { WK_ICONS, ICON_ALIASES } from "../lib/icons.js";
import { inkLine, whenSeen, parallax, reducedMotion } from "../lib/motion.js";
import { SOUND_NAMES, preview, soundSwitch } from "../lib/sound.js";

const NAMES = Object.keys(WK_ICONS);
const SIZES = [16, 20, 24, 32];
const BM = { camera: "Kamera", photo: "Gambar", video: "Video", voice: "Nota suara", wish: "Ucapan", qr: "Kod QR", print: "Cetak", tv: "TV", heart: "Suka", seal: "Meterai", envelope: "Sampul", postmark: "Cop pos", link: "Pautan", whatsapp: "WhatsApp", calendar: "Tarikh", place: "Tempat", lock: "Kunci", check: "Selesai", download: "Muat turun", share: "Kongsi", language: "Bahasa", sound: "Bunyi", soundOff: "Senyap", frame: "Bingkai", strip: "Jalur", boomerang: "Boomerang", eye: "Lihat", hide: "Sembunyi", swipe: "Leret", undo: "Buat asal", search: "Cari", user: "Tetamu", arrow: "Seterusnya", close: "Tutup", plus: "Tambah", copy: "Salin", clock: "Tempoh", edit: "Ubah" };
const RULES = [
  ["Tekan", "scale .97 · 90 ms", "Setiap butang, cip dan kad yang boleh diketik."],
  ["Hover", "naik 1 px · 160 ms", "Butang naik sedikit. Pautan melukis garis emas."],
  ["Fokus", "gelang marun 2 px · jarak 3 px", "Semua kawalan. Tidak pernah dibuang."],
  ["Berjaya", "tanda dilukis 360 ms", "Salin, simpan, lulus, aktifkan."],
  ["Toast", "naik 18 px · 380 ms · kekal 2.4 s", "Pengesahan yang tidak perlukan keputusan. Satu pada satu masa."],
  ["Garis dakwat", "dilukis 900 ms", "Di bawah tajuk apabila masuk skrin."],
  ["Kertas terapung", "gelung 6 s · ±8 px · ±2°", "Cetakan hiasan di tepi hero dan seksyen."],
  ["Paralaks", "belakang 4 px · depan 12 px", "Gambar hero dan cetakan berlapis, dari tetikus atau condong."],
  ["Masuk seksyen", "naik 24 px · 700 ms · 60 ms susunan", "Tajuk perkataan demi perkataan; senarai satu demi satu."],
  ["Upacara", "sehingga 3.6 s · sentiasa boleh dilangkau", "Meterai pecah, sampul, cop pos, ketibaan di TV, gambar timbul."]
];

const ground = (cls, ...kids) => h("div", { class: "bd-ground " + cls }, ...kids);

export function board() {
  const root = h("main", { class: "page bd" });
  root.append(h("header", { class: "bd-head" }, h("p", { class: "eyebrow" }, "v2 · Untuk semakan"), h("h1", {}, "Ikon, gerak dan bunyi"),
    h("p", {}, `Satu set ${NAMES.length} ikon dan satu set peraturan gerak untuk setiap halaman v2. Garis 1.75 px, bulat, sedikit tidak sekata, mengikut warna teks sekeliling.`),
    h("div", { class: "bd-row" }, soundSwitch(), h("span", { class: "bd-note" }, reducedMotion() ? "Kurang gerak: hidup" : "Kurang gerak: mati"))));

  // 1. icons
  const sizeNote = h("p", { class: "bd-note" }, "16 px dalam kapsyen dan baris jadual, 20 px pada butang, 24 px di sebelah tajuk, 32 px ke atas dalam ilustrasi.");
  const grid = (cls) => ground(cls, ...NAMES.map((n) => h("div", { class: "bd-ico" },
    h("div", { class: "bd-sizes" }, ...SIZES.map((s) => { const i = icon(n); i.style.fontSize = `${s / 1.25}px`; return i; })),
    h("span", {}, BM[n] || n))));
  root.append(h("section", {}, h("h2", {}, "1 · Set ikon"), sizeNote, h("div", { class: "bd-two" }, grid("cream"), grid("maroon")),
    h("p", { class: "bd-note" }, "Nama lama yang dipetakan: " + Object.entries(ICON_ALIASES).map(([a, b]) => `${a} → ${b}`).join(", "))));

  // 2. motion rules you can try
  let presses = 0;
  const pressBtn = h("button", { class: "btn light", type: "button" }, "Hantar");
  const pressOut = h("span", { class: "bd-note" }, "Ditekan 0 kali");
  pressBtn.addEventListener("click", () => { presses++; pressOut.textContent = `Ditekan ${presses} kali`; });
  const tickBtn = h("button", { class: "btn light", type: "button" }, icon("check"), "Simpan");
  tickBtn.addEventListener("click", () => { toast("Disimpan"); });
  const ink = inkLine(230);
  const inkBox = h("button", { class: "bd-ink", type: "button" }, h("span", {}, "Aiman & Alyana"), ink);
  inkBox.addEventListener("click", () => { ink.classList.remove("in"); void ink.getBoundingClientRect(); requestAnimationFrame(() => ink.classList.add("in")); });
  whenSeen(ink);
  const back = h("div", { class: "bd-par-back" });
  const front = h("div", { class: "bd-par-front" });
  const par = h("div", { class: "bd-par" }, back, front, h("span", {}, "Gerakkan tetikus. Belakang 4 px, depan 12 px."));
  parallax(par, [[back, 8], [front, 24]], { rotate: -4 });
  root.append(h("section", {}, h("h2", {}, "2 · Peraturan gerak"),
    h("table", { class: "bd-rules" }, h("tbody", {}, ...RULES.map(([n, spec, use]) => h("tr", {}, h("th", {}, n), h("td", {}, spec), h("td", {}, use))))),
    h("h3", {}, "Cuba setiap satu"),
    h("div", { class: "bd-try" },
      h("div", {}, h("span", { class: "bd-label" }, "Tekan · hover · fokus"), pressBtn, pressOut),
      h("div", {}, h("span", { class: "bd-label" }, "Tanda & toast"), tickBtn),
      h("div", {}, h("span", { class: "bd-label" }, "Garis dakwat"), inkBox),
      h("div", {}, h("span", { class: "bd-label" }, "Kertas terapung"), h("div", { class: "bd-float" }, h("i", { class: "paper-float" }), h("i", { class: "paper-float b" }))),
      h("div", {}, h("span", { class: "bd-label" }, "Paralaks"), par))));

  // 3. sounds
  root.append(h("section", {}, h("h2", {}, "3 · Bunyi"),
    h("p", { class: "bd-note" }, "Semua bunyi dijana dalam kod (tiada fail audio). Butang di sini sentiasa berbunyi; di dalam aplikasi ia hanya berbunyi jika suis dihidupkan."),
    h("div", { class: "bd-row wrap" }, ...SOUND_NAMES.map((n) => h("button", { class: "btn light inline", type: "button", onclick: () => preview(n) }, icon("sound"), n)))));
  return root;
}
