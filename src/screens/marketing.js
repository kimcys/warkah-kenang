import { h, icon } from "../lib/dom.js";
import { langSwitch, t } from "../lib/i18n.js";
import { PRICING, upgradePriceRM } from "../lib/pricing.js";
import { phoneLabel, setPageMeta, whatsappLink } from "../lib/site.js";
import { envelope } from "../lib/envelope.js";
import { sitePhoto } from "../lib/site-photos.js";
import { reducedMotion, setReducedMotion, storedMotion } from "../lib/motion.js";

// The public pages: the home page (/) and the pricing page (/harga). They sell Warkah Kenang to couples; the couple's sign-up
// and everything after it is at /app. Copy is Malay with English through t() (the switch in the top bar), like the guest pages.

// A same-page link. "/#cara" goes to the home page and scrolls to the section with that id.
const link = (go, href, ...kids) => h("a", { href, onclick: (e) => {
  if (e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  const [path, hash] = href.split("#");
  go(path || "/");
  if (hash) requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }));
} }, ...kids);
// The main button: the seal presses beside the label for a moment, then the page opens (at once with reduced motion).
const cta = (go, label, href = "/app", cls = "btn cream big") => h("a", { class: cls, href, onclick: (e) => {
  e.preventDefault();
  if (reducedMotion() || !cls.includes("cream")) { go(href); return; }
  e.currentTarget.classList.add("stamping");
  setTimeout(() => go(href), 260);
} }, label);

export function siteHeader({ go, rerender }, current) {
  return h("header", { class: "site-head" },
    h("div", { class: "site-wrap site-bar" },
      link(go, "/", h("img", { class: "site-logo", src: "/brand/wordmark-maroon.png", alt: "Warkah Kenang" })),
      h("nav", { class: "site-nav", "aria-label": t("Menu utama") },
        link(go, "/#cara", t("Cara ia berfungsi")),
        h("a", { href: "/harga", class: current === "harga" ? "on" : "", onclick: (e) => { e.preventDefault(); go("/harga"); } }, t("Harga")),
        link(go, "/demo", t("Contoh"))),
      h("div", { class: "site-actions" }, langSwitch(rerender), h("a", { class: "btn slim primary", href: "/app", onclick: (e) => { e.preventDefault(); go("/app"); } }, t("Log masuk")))));
}

export function siteFooter({ go }) {
  return h("footer", { class: "site-foot" },
    h("div", { class: "site-wrap foot-grid" },
      h("div", {},
        h("img", { class: "site-logo", src: "/brand/wordmark-cream.png", alt: "Warkah" }),
        h("p", {}, t("Setiap jemputan, satu kenangan."))),
      h("div", {}, h("strong", {}, t("Laman")),
        link(go, "/", t("Utama")), link(go, "/harga", t("Harga")), link(go, "/privasi", t("Notis Privasi")), link(go, "/terma", t("Terma Perkhidmatan")), link(go, "/demo", t("Contoh dinding")), link(go, "/app", t("Log masuk pasangan")), link(go, "/join", t("Saya tetamu: masukkan kod"))),
      h("div", {}, h("strong", {}, t("Hubungi kami")),
        h("a", { href: whatsappLink("Salam, saya mahu tanya tentang Warkah Kenang."), target: "_blank", rel: "noopener" }, `WhatsApp ${phoneLabel}`),
        h("p", { class: "fine" }, t("Pembayaran melalui WhatsApp dan pindahan bank buat masa ini. Kami aktifkan pakej anda selepas pembayaran diterima.")),
        motionToggle())));
}

// "Kurangkan gerakan": for people who have not turned motion down on their phone. Remembered on this device only, never sent to Warkah.
function motionToggle() {
  const label = () => (storedMotion(localStorage) ? t("Gerakan penuh") : t("Kurangkan gerakan"));
  const b = h("button", { type: "button", class: "motion-toggle", onclick: () => { setReducedMotion(!storedMotion(localStorage)); b.textContent = label(); } }, label());
  return b;
}

const section = (id, cls, ...kids) => h("section", { class: `site-sec ${cls || ""}`, id: id || null }, h("div", { class: "site-wrap" }, ...kids));
const heading = (eyebrow, title, sub) => h("div", { class: "site-title" }, h("p", { class: "eyebrow" }, eyebrow), h("h2", {}, title), sub ? h("p", { class: "site-lead" }, sub) : null);

const STEPS = () => [
  ["1", t("Cipta majlis anda"), t("Daftar dengan e-mel, isi nama dan tarikh. Mula percuma, tanpa kad kredit.")],
  ["2", t("Kongsi kod QR"), t("Cetak standee atau letak pautan di kad jemputan. Tetamu imbas dan terus hantar, tanpa aplikasi dan tanpa akaun.")],
  ["3", t("Kumpul kenangan"), t("Anda luluskan dahulu atau biarkan terus ke dinding. Paparkan di skrin majlis dan muat turun selepas itu.")]
];

const GUEST_FEATURES = () => [
  ["camera", t("Swafoto berbingkai"), t("Ambil gambar dengan bingkai majlis, tapis dan pelekat.")],
  ["images", t("Muat naik dari galeri"), t("Pilih gambar sedia ada daripada telefon.")],
  ["pen", t("Ucapan pada kad"), t("Tulis doa dan ucapan pada kad kertas yang cantik.")],
  ["mic", t("Nota suara"), t("Rakam doa dengan suara sendiri.")],
  ["video", t("Video"), t("Mesej video pendek dengan sari kata (Kenang Warkah ke atas).")],
  ["quiz", t("Kuiz dan cabaran"), t("Teka pengantin, cabaran gambar dan papan markah.")]
];

const COUPLE_FEATURES = () => [
  [t("Anda yang lulus"), t("Tiga cara: semua terus ke dinding, ucapan sahaja, atau lulus satu persatu. Sembunyikan apa-apa bila-bila masa.")],
  [t("Tutup muat naik bila-bila"), t("Satu butang apabila anda mahu berhenti menerima kenangan baharu. Dinding masih boleh dilihat.")],
  [t("Skrin majlis"), t("Persembahan gambar yang berubah sendiri, dengan kod QR supaya tetamu terus menyertai.")],
  [t("Standee QR sedia cetak"), t("Halaman cetak dengan nama anda dan kod QR untuk meja tetamu.")],
  [t("Muat turun semua"), t("Simpan gambar kegemaran anda. Kenang Warkah Penuh ada ZIP semua kenangan dan video sorotan.")],
  [t("Privasi"), t("Kenangan dipadam selepas tempoh dinding tamat. Hanya yang mempunyai pautan boleh melihat dinding anda.")]
];

const FAQ = () => [
  [t("Adakah tetamu perlu memasang aplikasi?"), t("Tidak. Tetamu mengimbas kod QR dan terus menggunakan pelayar telefon. Tiada akaun dan tiada kata laluan.")],
  [t("Berapa lama dinding aktif?"), t("Pakej percuma: 3 hari. Kenang Warkah dan Penuh: 14 hari selepas tarikh majlis (bagi setiap majlis). Selepas itu semua kenangan dipadam, jadi muat turun yang anda mahu sebelum tarikh itu. Kami akan menghantar peringatan e-mel.")],
  [t("Bagaimana membayar?"), t("Mulakan dengan pakej percuma. Apabila mahu naik taraf, tekan butang di akaun anda dan hubungi kami di WhatsApp. Kami aktifkan pakej selepas pembayaran diterima. Pembayaran dalam talian akan dibuka kemudian.")],
  [t("Apa yang berlaku jika saya naik taraf?"), t("Anda hanya membayar beza harga. Contohnya, dari Kenang Warkah ke Penuh ialah RM{n}.", { n: upgradePriceRM("foto", "penuh") })],
  [t("Siapa yang boleh melihat kenangan?"), t("Kenangan yang anda luluskan muncul di dinding majlis, yang dikongsi melalui kod QR. Anda boleh menyembunyikan apa-apa kenangan bila-bila masa.")],
  [t("Berapa banyak majlis boleh saya cipta?"), t("Kenang Warkah untuk satu majlis. Kenang Warkah Penuh untuk dua majlis, contohnya akad dan resepsi, dan setiap satu mendapat tempoh dinding sendiri.")]
];

/* ---------- pricing ---------- */
const num = (n) => String(n);
const planBlurb = {
  preview: () => t("Cuba sendiri sebelum membayar."),
  foto: () => t("Semua yang pasangan perlukan untuk satu majlis."),
  penuh: () => t("Dua majlis dan semua tambahan.")
};
const planLines = (p) => [
  p.photoCap == null ? t("Gambar tanpa had") : t("Sehingga {n} gambar", { n: p.photoCap }),
  t("Nota suara sehingga {n} saat", { n: p.voiceS }),
  p.videoS ? t("Video sehingga {n} saat", { n: p.videoS }) : null,
  p.events > 1 ? t("{n} majlis", { n: p.events }) : t("1 majlis"),
  p.events > 1 ? t("Dinding aktif {n} hari selepas setiap majlis", { n: p.days }) : t("Dinding aktif {n} hari selepas majlis", { n: p.days }),
  p.boomerang ? t("Boomerang") : null,
  p.strip3 ? t("Jalur 1 hingga 6 gambar") : null,
  p.zip ? t("ZIP semua kenangan dan video sorotan") : null
].filter(Boolean);

function planCard({ go }, p, { featured }) {
  return h("article", { class: `plan-card${featured ? " featured" : ""}` },
    featured ? h("span", { class: "plan-flag" }, t("Paling popular")) : null,
    h("h3", {}, p.name),
    h("p", { class: "plan-price" }, p.priceRM === 0 ? t("Percuma") : `RM${p.priceRM}`, p.priceRM ? h("small", {}, ` ${t("sekali bayar")}`) : null),
    h("p", { class: "plan-blurb" }, planBlurb[p.id]()),
    h("ul", {}, planLines(p).map((l) => h("li", {}, icon("check"), l))),
    cta(go, p.priceRM === 0 ? t("Mula percuma") : t("Mula percuma, naik taraf kemudian"), "/app", featured ? "btn primary" : "btn light"));
}

function compareTable() {
  const yes = h("span", { class: "yes", role: "img", "aria-label": t("Ya") }, icon("check"));
  const no = h("span", { class: "no", role: "img", "aria-label": t("Tiada") }, "–");
  const rows = [
    [t("Harga"), (p) => (p.priceRM === 0 ? t("Percuma") : `RM${p.priceRM}`)],
    [t("Bilangan majlis"), (p) => num(p.events)],
    [t("Gambar"), (p) => (p.photoCap == null ? t("Tanpa had") : t("Sehingga {n}", { n: p.photoCap }))],
    [t("Nota suara"), (p) => t("{n} saat", { n: p.voiceS })],
    [t("Video"), (p) => (p.videoS ? t("{n} saat", { n: p.videoS }) : no.cloneNode(true))],
    [t("Bingkai kamera"), (p) => (p.frames == null ? t("Semua bingkai") : num(p.frames))],
    [t("Dinding aktif selepas majlis"), (p) => t("{n} hari", { n: p.days })],
    [t("Boomerang"), (p) => (p.boomerang ? yes.cloneNode(true) : no.cloneNode(true))],
    [t("Jalur 1 hingga 6 gambar"), (p) => (p.strip3 ? yes.cloneNode(true) : no.cloneNode(true))],
    [t("Muat turun ZIP"), (p) => (p.zip ? yes.cloneNode(true) : no.cloneNode(true))],
    [t("Video sorotan majlis"), (p) => (p.reel ? yes.cloneNode(true) : no.cloneNode(true))]
  ];
  return h("div", { class: "cmp-wrap" }, h("table", { class: "cmp" },
    h("caption", { class: "sr" }, t("Perbandingan pakej")),
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, ""), PRICING.map((p) => h("th", { scope: "col" }, p.name)))),
    h("tbody", {}, rows.map(([label, cell]) => h("tr", {}, h("th", { scope: "row" }, label), PRICING.map((p) => h("td", {}, cell(p))))))));
}

const INCLUDED = () => [
  t("Kod QR dan standee sedia cetak"), t("Kelulusan kenangan oleh pasangan"), t("Reaksi dan komen tetamu"),
  t("Kuiz pasangan dan cabaran gambar"), t("Skrin persembahan di majlis"), t("Bahasa Melayu dan English"), t("Tiada aplikasi untuk tetamu")
];

const faqList = () => h("div", { class: "faq" }, FAQ().map(([q, a]) => h("details", {}, h("summary", {}, q), h("p", {}, a))));

/* ---------- pages ---------- */
// A real couple's photos in a Warkah photo strip: what a guest's memory looks like. Shown only when the photos are there.
function sampleSection() {
  const photos = ["strip1", "strip2", "strip3", "strip4"].map(sitePhoto);
  if (photos.some((p) => !p)) return null;
  return section("contoh", "", heading(t("Contoh sebenar"), t("Beginilah rupa kenangan anda"), t("Gambar sebenar daripada seorang pasangan, dalam bingkai jalur Warkah.")),
    h("figure", { class: "strip-sample" },
      h("div", { class: "ss-grid" }, photos.map((p) => h("img", { src: p.src, srcset: p.srcset, sizes: "(max-width: 760px) 42vw, 230px", width: 230, height: 230, alt: p.alt, loading: "lazy" }))),
      h("figcaption", {}, t("Gambar dengan izin pasangan"))),
    h("p", { class: "center more" }, t("Tetamu memilih bingkai dan susun atur sebelum menghantar. Jalur 1 hingga 6 gambar.")));
}

// The hero picture: a sample couple's envelope. It opens once per visit (about 1.6 s; a tap, a key or a scroll skips it), then three
// notes land around it. With reduced motion, or on a return visit, it is simply open. Decorative, so hidden from screen readers.
function heroArt() {
  const credit = t("Gambar dengan izin pasangan");
  const letterPhoto = sitePhoto("letter"), printPhoto = sitePhoto("print");
  // With the real photos the letter carries a picture (no names: they are not the sample couple); without them, the sample letter.
  const env = envelope({ initials: "W", liner: "songket", size: 1.05, state: "closed",
    letter: letterPhoto ? { photo: letterPhoto.src, photoSrcset: letterPhoto.srcset, photoAlt: "", caption: credit, names: [] } : { eyebrow: [t("Majlis Resepsi")], names: ["Aiman", "Alyana"], line: t("Tinggalkan sepatah doa atau sekeping gambar untuk kami simpan.") } });
  const art = h("div", { class: "hero-art", "aria-hidden": "true" }, env.el,
    printPhoto
      ? h("figure", { class: "art-print a1" }, h("img", { src: printPhoto.src, srcset: printPhoto.srcset, sizes: "150px", width: 150, height: 188, alt: "", loading: "eager" }), h("figcaption", {}, credit))
      : h("div", { class: "art-card tone-cream a1" }, h("p", {}, "“", t("Semoga berkekalan hingga ke syurga."), "”"), h("small", {}, "Mak Long")),
    h("div", { class: "art-card tone-maroon a2" }, icon("mic"), h("small", {}, t("Nota suara · 0:12"))),
    h("div", { class: "art-card tone-sage a3" }, h("p", {}, "“", t("Tahniah! Bahagia selalu."), "”"), h("small", {}, "Kak Ain")));
  let seen = false;
  try { seen = sessionStorage.getItem("kenang-hero-seen") === "1"; } catch { /* private mode */ }
  const settle = () => art.classList.add("settled");
  if (seen || reducedMotion()) { env.set("out"); settle(); return art; }
  let player = null, skipped = false;
  const skip = () => { if (skipped) return; skipped = true; player?.finish(); settle(); for (const ev of ["pointerdown", "keydown", "wheel"]) window.removeEventListener(ev, skip); };
  const start = setTimeout(() => {
    try { sessionStorage.setItem("kenang-hero-seen", "1"); } catch { /* private mode */ }
    player = env.play("open", () => setTimeout(settle, 300));
  }, 500);
  for (const ev of ["pointerdown", "keydown", "wheel"]) window.addEventListener(ev, skip, { passive: true });
  art.addEventListener("remove", () => clearTimeout(start));
  return art;
}

// Sections fade up as they come into view (transform and opacity only). Not at all with reduced motion. Anything above the bottom of the
// screen is shown, so a jump straight down the page (an anchor link) never leaves the sections it skipped invisible.
function revealOnScroll(root) {
  if (reducedMotion()) return;
  const pending = new Set(root.querySelectorAll(".site-title, .steps li, .feat, .plan-card, .faq details, .site-final .site-wrap"));
  let i = 0;
  for (const el of pending) { el.classList.add("rv"); el.style.setProperty("--i", String(i++ % 3)); }
  let queued = false;
  const check = () => {
    queued = false;
    const edge = window.innerHeight * 0.94;
    for (const el of pending) if (!el.isConnected || el.getBoundingClientRect().top < edge) { el.classList.add("rv-in"); pending.delete(el); }
    if (!pending.size) { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); }
  };
  const on = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
  window.addEventListener("scroll", on, { passive: true });
  window.addEventListener("resize", on);
  requestAnimationFrame(() => requestAnimationFrame(check)); // once it is on the page: whatever is already in view
}

export function home(ctx) {
  const { go } = ctx;
  setPageMeta("Warkah Kenang: dinding kenangan majlis anda", t("Tetamu hantar gambar, video, ucapan dan nota suara melalui kod QR. Tanpa aplikasi. Mula percuma."));
  const page = h("div", { class: "site-page" },
    siteHeader(ctx, "home"),
    h("section", { class: "site-hero" },
      h("div", { class: "site-wrap hero-grid" },
        h("div", { class: "hero-copy" },
          h("p", { class: "hero-eyebrow" }, t("Setiap jemputan, satu kenangan.")),
          h("h1", {}, t("Dinding kenangan majlis anda, daripada telefon setiap tetamu")),
          h("p", { class: "hero-lead" }, t("Tetamu mengimbas satu kod QR dan menghantar gambar, video, ucapan dan nota suara. Anda luluskan dan simpan semuanya di satu tempat. Tanpa aplikasi.")),
          h("div", { class: "hero-cta" }, cta(go, t("Cipta majlis percuma")), cta(go, t("Lihat contoh dinding"), "/demo", "btn ghost big")),
          h("p", { class: "hero-note" }, t("Tanpa kad kredit. Dibuat di Malaysia."))),
        heroArt())),

    section("cara", "", heading(t("Cara ia berfungsi"), t("Tiga langkah, sebelum hari majlis")),
      h("ol", { class: "steps" }, STEPS().map(([n, title, body]) => h("li", {}, h("span", { class: "step-n" }, n), h("h3", {}, title), h("p", {}, body))))),

    sampleSection(),

    section("tetamu", "", heading(t("Untuk tetamu"), t("Mudah sehingga nenek pun boleh"), t("Buka pelayar, imbas, hantar. Teks besar dan dua bahasa tersedia.")),
      h("div", { class: "feat-grid" }, GUEST_FEATURES().map(([ico, title, body]) => h("article", { class: "feat" }, h("span", { class: "feat-ico" }, icon(ico)), h("h3", {}, title), h("p", {}, body))))),

    section("pasangan", "tint", heading(t("Untuk pasangan"), t("Anda yang pegang kawalan")),
      h("div", { class: "feat-grid two" }, COUPLE_FEATURES().map(([title, body]) => h("article", { class: "feat plain" }, h("h3", {}, title), h("p", {}, body))))),

    section("harga", "", heading(t("Harga"), t("Bayar sekali, tiada langganan"), t("Mula percuma. Naik taraf bila anda sudah bersedia dan hanya bayar beza harga.")),
      h("div", { class: "plan-grid" }, PRICING.map((p) => planCard(ctx, p, { featured: p.id === "foto" }))),
      h("p", { class: "center more" }, link(go, "/harga", t("Lihat perbandingan penuh dan soalan lazim")))),

    section("soalan", "tint", heading(t("Soalan lazim"), t("Sebelum anda mula")), faqList()),

    h("section", { class: "site-final" }, h("div", { class: "site-wrap" },
      h("h2", {}, t("Jemput kenangan ke majlis anda")),
      h("p", {}, t("Cipta majlis percuma dalam beberapa minit.")),
      cta(go, t("Cipta majlis percuma")))),
    siteFooter(ctx));
  revealOnScroll(page);
  return page;
}

export function pricing(ctx) {
  const { go } = ctx;
  setPageMeta("Harga: Warkah Kenang", t("Kenang Percuma, Kenang Warkah RM79 dan Kenang Warkah Penuh RM149. Bayar sekali, tiada langganan."));
  return h("div", { class: "site-page" },
    siteHeader(ctx, "harga"),
    section("", "page-top", heading(t("Harga"), t("Bayar sekali, tiada langganan"), t("Mula dengan pakej percuma. Naik taraf bila-bila dan hanya bayar beza harga.")),
      h("div", { class: "plan-grid" }, PRICING.map((p) => planCard(ctx, p, { featured: p.id === "foto" })))),
    section("", "tint", heading(t("Perbandingan"), t("Apa yang termasuk dalam setiap pakej")), compareTable(),
      h("h3", { class: "inc-h" }, t("Termasuk dalam semua pakej")),
      h("ul", { class: "inc" }, INCLUDED().map((l) => h("li", {}, icon("check"), l)))),
    section("", "", heading(t("Cara membayar"), t("Mudah dan jelas"), t("Pembayaran dalam talian akan dibuka kemudian. Sekarang, kami aktifkan pakej anda selepas pembayaran diterima melalui WhatsApp.")),
      h("div", { class: "pay-row" },
        h("a", { class: "btn primary big", href: whatsappLink("Salam, saya mahu tanya tentang pakej Warkah Kenang."), target: "_blank", rel: "noopener" }, `WhatsApp ${phoneLabel}`),
        cta(go, t("Cipta majlis percuma"), "/app", "btn light big"))),
    section("", "tint", heading(t("Soalan lazim"), t("Sebelum anda mula")), faqList()),
    siteFooter(ctx));
}
