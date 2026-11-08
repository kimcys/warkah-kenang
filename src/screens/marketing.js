import { h, icon, toast } from "../lib/dom.js";
import { langSwitch, t } from "../lib/i18n.js";
import { PRICING, PAID_PLANS, FREE_PLAN, upgradePriceRM } from "../lib/pricing.js";
import { phoneLabel, setPageMeta, whatsappLink } from "../lib/site.js";
import { reducedMotion, setReducedMotion, storedMotion, whenSeen } from "../lib/motion.js";
import { brandLock } from "../lib/brand.js";
import { soundSwitch } from "../lib/sound.js";

// The public pages: the home page (/) and the pricing page (/harga). They sell Warkah Kenang to couples; the couple's sign-up
// and everything after it is at /app. Copy is Malay with English through t() (the switch in the top bar), like the guest pages.

// A same-page link. "/#cara" goes to the home page and scrolls to the section with that id.
const link = (go, href, ...kids) => h("a", { href, onclick: (e) => {
  if (e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  const [path, hash] = href.split("#");
  const same = (path || "/") === location.pathname;
  if (!same) go(path || "/");
  if (hash) scrollToId(hash, same);
} }, ...kids);
// Scrolls to a section a little below the top bar; on another page it waits (up to 3 s) for the section to be drawn.
function scrollToId(id, smooth, tries = 0) {
  const el = document.getElementById(id);
  if (el) { window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 54, behavior: smooth && !reducedMotion() ? "smooth" : "auto" }); return; }
  if (tries < 60) setTimeout(() => scrollToId(id, smooth, tries + 1), 50);
}
// The main button: the seal presses beside the label for a moment, then the page opens (at once with reduced motion).
const cta = (go, label, href = "/app", cls = "btn cream big") => h("a", { class: cls, href, onclick: (e) => {
  e.preventDefault();
  if (reducedMotion() || !cls.includes("cream")) { go(href); return; }
  e.currentTarget.classList.add("stamping");
  setTimeout(() => go(href), 260);
} }, label);

// The top bar: the seal and wordmark, four icon links, the language switch, "Log masuk". It slims down once the page is scrolled, a thin line along
// its bottom shows how far down the page you are, and the "Cipta majlis percuma" button joins it once the hero has gone (always on other pages).
let offScroll = null;
export function siteHeader({ go, rerender }, current) {
  const onHome = current === "home";
  const item = (href, ico, label, key) => { const a = link(go, href, icon(ico), h("span", {}, label)); a.dataset.nav = key; return a; };
  const links = [["/#how", "qr", t("Cara"), "how"], ["/#wall", "photo", t("Dinding"), "wall"], ["/#tv", "tv", "TV", "tv"]];
  const burger = h("button", { type: "button", class: "site-burger", "aria-label": t("Menu"), "aria-expanded": "false", "aria-controls": "site-menu" }, h("i"), h("i"), h("i"));
  const menu = h("div", { class: "site-menu", id: "site-menu", hidden: true });
  const closeMenu = () => { burger.setAttribute("aria-expanded", "false"); head.classList.remove("menu-open"); document.body.classList.remove("noscroll"); setTimeout(() => { if (!head.classList.contains("menu-open")) menu.hidden = true; }, 320); };
  const openMenu = () => { menu.hidden = false; void menu.offsetWidth; burger.setAttribute("aria-expanded", "true"); head.classList.add("menu-open"); document.body.classList.add("noscroll"); };
  burger.addEventListener("click", () => (head.classList.contains("menu-open") ? closeMenu() : openMenu()));
  const mlink = (href, ico, label, key, k) => { const a = link(go, href, h("span", { class: "sm-ic" }, icon(ico)), h("span", {}, label)); a.style.setProperty("--i", String(k)); a.addEventListener("click", closeMenu, true); if (key) a.dataset.nav = key; return a; };
  menu.append(
    ...links.map(([href, ico, label, key], k) => mlink(href, ico, label, key, k)),
    mlink("/harga", "calendar", t("Harga"), null, 3),
    h("div", { class: "sm-row", style: "--i:4" }, soundSwitch(), h("span", { class: "sm-lang" }, langSwitch(rerender))),
    h("a", { class: "sm-cta", href: "/app", style: "--i:5", onclick: (e) => { e.preventDefault(); closeMenu(); go("/app"); } }, icon("plus"), t("Cipta majlis percuma")),
    h("a", { class: "sm-login", href: "/app", style: "--i:6", onclick: (e) => { e.preventDefault(); closeMenu(); go("/app"); } }, icon("user"), t("Log masuk")));
  const bar = h("div", { class: "site-wrap site-bar" },
    link(go, "/", brandLock("maroon", "Warkah Kenang")),
    h("nav", { class: "site-nav", "aria-label": t("Menu utama") },
      item("/#how", "qr", t("Cara"), "how"), item("/#wall", "photo", t("Dinding"), "wall"), item("/#tv", "tv", "TV", "tv"),
      h("a", { href: "/harga", class: current === "harga" ? "on" : "", onclick: (e) => { e.preventDefault(); go("/harga"); } }, icon("calendar"), h("span", {}, t("Harga")))),
    h("div", { class: "site-actions" },
      soundSwitch({ compact: true }),
      h("span", { class: "site-lang" }, langSwitch(rerender)),
      h("a", { class: "site-new", href: "/app", onclick: (e) => { e.preventDefault(); go("/app"); } }, icon("plus"), t("Cipta majlis percuma")),
      h("a", { class: "site-login", href: "/app", onclick: (e) => { e.preventDefault(); go("/app"); } }, icon("user"), t("Log masuk"))),
    burger);
  const line = h("i", { class: "site-prog", "aria-hidden": "true" });
  const head = h("header", { class: `site-head${onHome ? " on-home" : ""}` }, bar, line, menu);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && head.classList.contains("menu-open")) closeMenu(); });
  head.setActive = (k) => head.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === k || (k === "qr" && a.dataset.nav === "how")));
  offScroll?.();
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    line.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    head.classList.toggle("slim", scrollY > 40);
    head.classList.toggle("with-cta", !onHome || scrollY > innerHeight * 0.8);
  };
  addEventListener("scroll", onScroll, { passive: true });
  offScroll = () => removeEventListener("scroll", onScroll);
  onScroll();
  return head;
}

export function siteFooter({ go }) {
  return h("footer", { class: "site-foot" },
    h("div", { class: "site-wrap foot-grid" },
      h("div", {},
        brandLock("cream", "Warkah"),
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

const FAQ = () => [
  ["guest", t("Adakah tetamu perlu memasang aplikasi?"), t("Tidak. Tetamu mengimbas kod QR dan terus menggunakan pelayar telefon. Tiada akaun dan tiada kata laluan.")],
  ["plan", t("Apakah beza demo dengan majlis percuma?"), t("Demo tanpa pendaftaran disimpan pada peranti ini sahaja. Majlis percuma ialah majlis sebenar dengan semua ciri, tetapi terhad kepada {n} kiriman keseluruhan dan akses {days} hari selepas majlis.", { n: FREE_PLAN.memoryCap, days: FREE_PLAN.days })],
  ["plan", t("Apakah beza Satu Majlis dengan Dua Majlis?"), t("Kedua-dua pakej berbayar mempunyai ciri yang sama. Pilih satu majlis, atau dua majlis seperti akad dan resepsi. Setiap majlis mempunyai dinding dan tempoh akses sendiri.")],
  ["data", t("Berapa lama dinding aktif?"), t("Majlis percuma aktif {free} hari selepas tarikh majlis. Kedua-dua pakej berbayar aktif {paid} hari selepas tarikh setiap majlis. Muat turun kenangan sebelum tempoh akses berakhir; data dipadam mengikut jadual pembersihan.", { free: FREE_PLAN.days, paid: PAID_PLANS[0].days })],
  ["pay", t("Bagaimana membayar?"), t("Cipta majlis percuma dahulu. Pilih naik taraf dalam akaun, hubungi kami melalui WhatsApp dan buat pindahan bank menggunakan butiran yang kami berikan. Kami mengaktifkan pakej selepas pembayaran diterima.")],
  ["pay", t("Apa yang berlaku jika saya naik taraf?"), t("Naik taraf pada majlis sedia ada mengekalkan pautan dan kenangan yang masih disimpan. Anda membayar beza harga; contoh Satu Majlis ke Dua Majlis ialah RM{n}. Jumlah untuk akaun anda ditunjukkan pada tawaran naik taraf.", { n: upgradePriceRM("foto", "penuh") })],
  ["guest", t("Siapa yang boleh melihat kenangan?"), t("Tetamu yang mempunyai akses ke dinding boleh melihat kiriman awam yang diluluskan. Tetapan kelulusan pengantin menentukan bila kiriman baharu muncul. Kiriman peribadi kekal untuk pengantin sahaja.")]
];

/* ---------- pricing: choose event count first, then inspect the shared features ---------- */
const eventCount = (n) => n === 1 ? t("1 majlis") : t("{n} majlis", { n });
const planAccess = (p) => t("{n} hari selepas tarikh setiap majlis", { n: p.days });
const priceLabel = (p) => p.priceRM === null ? t("Belum tersedia") : p.priceRM === 0 ? t("Percuma") : `RM${p.priceRM}`;

function planCard({ go }, p) {
  return h("article", { class: "plan-card paid-plan", "data-plan": p.id },
    h("span", { class: "plan-flag", style: "visibility:hidden", "aria-hidden": "true" }, p.events === 1 ? t("Pilihan untuk satu majlis") : t("Pilihan untuk dua majlis")),
    h("h3", {}, p.name),
    h("p", { class: "plan-price" }, priceLabel(p), h("small", {}, t("sekali bayar"))),
    h("p", { class: "plan-blurb" }, p.events === 1 ? t("Untuk satu majlis, contohnya resepsi.") : t("Untuk dua majlis, contohnya akad dan resepsi.")),
    h("dl", { class: "paid-facts" }, h("div", {}, h("dt", {}, t("Bilangan majlis")), h("dd", {}, eventCount(p.events))),
      h("div", {}, h("dt", {}, t("Had kiriman keseluruhan")), h("dd", {}, t("Tanpa had pakej"))),
      h("div", {}, h("dt", {}, t("Tempoh akses")), h("dd", {}, planAccess(p)))),
    h("p", { class: "paid-same" }, icon("check"), t("Semua ciri berbayar yang sama")),
    p.priceRM === null ? null : cta(go, t("Cipta majlis percuma"), "/app", "btn primary"));
}

function planGrid(ctx) {
  let events = 1;
  const cards = PAID_PLANS.map((p) => ({ plan: p, node: planCard(ctx, p) }));
  const recommendation = h("p", { class: "pricing-recommendation", role: "status", "aria-live": "polite" });
  const options = [1, 2].map((n) => {
    const input = h("input", { type: "radio", name: "event-count", value: n, checked: n === events, onchange: () => { events = n; paint(); } });
    return h("label", {}, input, eventCount(n));
  });
  const paint = () => {
    cards.forEach(({ plan, node }) => { const on = plan.events === events; node.classList.toggle("featured", on); const badge = node.querySelector(".plan-flag"); badge.style.visibility = on ? "visible" : "hidden"; badge.setAttribute("aria-hidden", String(!on)); });
    recommendation.textContent = t("Pilihan untuk anda: {name}. Semua ciri berbayar sama.", { name: PAID_PLANS.find((p) => p.events === events).name });
  };
  paint();
  return h("div", { class: "plan-wrap" }, h("fieldset", { class: "event-count" }, h("legend", {}, t("Berapa majlis yang anda perlukan?")), ...options),
    recommendation, h("div", { class: "paid-grid" }, ...cards.map((c) => c.node)),
    h("p", { class: "pricing-note" }, t("Mulakan dengan majlis percuma dalam akaun anda. Pilih pakej dan naik taraf apabila bersedia. Tiada langganan.")));
}

function paidFeatures() {
  const shared = (key) => PAID_PLANS.every((p) => p[key]);
  const lines = [
    PAID_PLANS.every((p) => p.photoCap === null) ? t("Gambar tanpa had pakej") : null,
    t("Nota suara sehingga {n} saat", { n: Math.min(...PAID_PLANS.map((p) => p.voiceS)) }),
    shared("video") ? t("Video sehingga {n} saat", { n: Math.min(...PAID_PLANS.map((p) => p.videoS)) }) : null,
    PAID_PLANS.every((p) => p.frames === null) ? t("Pilihan bingkai penuh") : null,
    shared("boomerang") ? t("Boomerang") : null,
    shared("strip3") ? t("Jalur 1 hingga 6 gambar") : null,
    shared("zip") ? t("Muat turun ZIP") : null,
    shared("reel") ? t("Video sorotan majlis") : null
  ].filter(Boolean);
  return h("div", { class: "paid-shared" }, h("ul", { class: "inc" }, lines.map((line) => h("li", {}, icon("check"), line))),
    h("p", { class: "pricing-note" }, t("Bingkai yang dilihat tetamu mengikut pilihan pengantin. Tempoh akses dikira berasingan daripada tarikh setiap majlis.")));
}

function accessChoices({ go }) {
  return h("div", { class: "access-grid" },
    h("article", { class: "access-card", "data-access": "demo" }, h("span", { class: "eyebrow" }, t("Demo")), h("h3", {}, t("Cuba tanpa pendaftaran")),
      h("p", {}, t("Cuba pengalaman tetamu dengan kandungan contoh dan kiriman sendiri. Demo disimpan dalam pelayar pada peranti ini sahaja, termasuk reaksi dan komen.")),
      h("p", { class: "pricing-note" }, t("Demo ialah contoh pada peranti ini sahaja. Majlis percuma sebenar turut mempunyai semua ciri, dengan had kiriman dan tempoh akses.")),
      cta(go, t("Cuba demo"), "/demo?welcome", "btn light")),
    h("article", { class: "access-card", "data-access": "free" }, h("span", { class: "eyebrow" }, FREE_PLAN.name), h("h3", {}, t("Majlis sebenar, dengan had percuma")),
      h("ul", { class: "inc" }, [eventCount(FREE_PLAN.events), t("Sehingga {n} kiriman keseluruhan", { n: FREE_PLAN.memoryCap }),
        t("Nota suara sehingga {n} saat", { n: FREE_PLAN.voiceS }), t("Video sehingga {n} saat", { n: FREE_PLAN.videoS }), t("Pilihan bingkai penuh"), planAccess(FREE_PLAN)].map((line) => h("li", {}, icon("check"), line))),
      h("p", { class: "pricing-note" }, t("Semua ciri termasuk video, boomerang, jalur 1 hingga 6 gambar, ZIP dan video sorotan. Had kiriman dikongsi oleh semua tetamu dan semua jenis kenangan, termasuk kiriman ujian.")),
      h("p", { class: "pricing-note" }, t("Muat turun sebelum akses tamat. Kandungan pelayan majlis percuma, termasuk gambar kulit dan bingkai sendiri, dipadam melalui pembersihan harian selepas tamat tempoh.")),
      cta(go, t("Cipta majlis percuma"), "/app", "btn primary")));
}

function compareTable() {
  const included = (value) => value ? t("Termasuk") : t("Tidak termasuk");
  const rows = [
    [t("Harga"), (p) => priceLabel(p)],
    [t("Bilangan majlis"), (p) => eventCount(p.events)],
    [t("Tempoh akses"), planAccess],
    [t("Had kiriman keseluruhan"), (p) => p.memoryCap == null ? t("Tanpa had pakej") : t("Sehingga {n}", { n: p.memoryCap })],
    [t("Gambar"), (p) => p.memoryCap != null ? t("Dalam had {n} kiriman keseluruhan", { n: p.memoryCap }) : p.photoCap === null ? t("Tanpa had pakej") : t("Sehingga {n}", { n: p.photoCap })],
    [t("Nota suara"), (p) => t("{n} saat", { n: p.voiceS })],
    [t("Video"), (p) => p.videoS ? t("{n} saat", { n: p.videoS }) : t("Tidak termasuk")],
    [t("Bingkai kamera"), (p) => p.frames === null ? t("Pilihan bingkai penuh") : String(p.frames)],
    [t("Boomerang"), (p) => included(p.boomerang)],
    [t("Jalur 1 hingga 6 gambar"), (p) => included(p.strip3)],
    [t("Muat turun ZIP"), (p) => included(p.zip)],
    [t("Video sorotan majlis"), (p) => included(p.reel)]
  ];
  return h("details", { class: "pricing-details" }, h("summary", {}, t("Lihat perbandingan penuh")),
    h("div", { class: "pricing-comparison" }, rows.map(([label, value]) => h("section", { class: "pricing-comparison-row" },
      h("h3", {}, label), h("dl", {}, PRICING.map((plan) => h("div", { "data-plan": plan.id }, h("dt", {}, plan.name), h("dd", {}, value(plan)))))))));
}

export function pricingSummary({ go }) {
  return h("section", { class: "home-pricing site-wrap" }, h("h2", {}, t("Satu majlis atau dua majlis?")),
    h("p", {}, t("Kedua-dua pakej berbayar mempunyai ciri yang sama. Pilih mengikut bilangan majlis.")),
    h("div", { class: "home-price-grid" }, PAID_PLANS.map((p) => h("article", {}, h("h3", {}, p.name), h("strong", {}, priceLabel(p)),
      h("span", {}, t("sekali bayar")), h("p", {}, eventCount(p.events), " · ", planAccess(p))))),
    h("p", {}, t("Majlis percuma: semua ciri, {n} kiriman keseluruhan dan akses {days} hari selepas majlis. Demo tanpa pendaftaran disimpan pada peranti ini sahaja.", { n: FREE_PLAN.memoryCap, days: FREE_PLAN.days })),
    cta(go, t("Bandingkan pakej"), "/harga", "btn light"));
}

const INCLUDED = () => [
  t("Kod QR dan standee sedia cetak"), t("Kelulusan kenangan oleh pasangan"), t("Reaksi dan komen tetamu"),
  t("Kuiz pasangan dan cabaran gambar"), t("Skrin persembahan di majlis"), t("Bahasa Melayu dan English"), t("Tiada aplikasi untuk tetamu")
];

// "Soalan lazim": a search box and topic chips narrow the list, and the questions open one at a time with a smooth slide.
function faqList() {
  const TOPICS = () => [["all", t("Semua"), "seal"], ["guest", t("Tetamu"), "user"], ["pay", t("Bayaran"), "whatsapp"], ["plan", t("Pakej"), "calendar"], ["data", t("Data"), "download"]];
  let topic = "all"; let q = ""; let open = -1;
  const chips = h("div", { class: "fq-chips", role: "group", "aria-label": t("Topik") });
  const field = h("input", { class: "fq-search", type: "search", placeholder: t("Cari soalan…"), "aria-label": t("Cari soalan…"), autocomplete: "off" });
  const list = h("div", { class: "fq-list" });
  const empty = h("p", { class: "fq-empty", hidden: true }, t("Tiada soalan sepadan. WhatsApp kami dan kami bantu."));
  const items = FAQ().map(([cat, ques, ans], k) => {
    const body = h("div", { class: "fq-body" }, h("div", {}, h("p", {}, ans)));
    const btn = h("button", { type: "button", class: "fq-q", "aria-expanded": "false", onclick: () => { open = open === k ? -1 : k; paint(); } }, h("span", { class: "fq-ico" }, icon({ guest: "user", pay: "whatsapp", plan: "calendar", data: "download" }[cat])), h("span", { class: "fq-t" }, ques), h("span", { class: "fq-pm" }, icon("plus")));
    const el = h("div", { class: "fq-item", style: `--i:${k}` }, btn, body);
    return { cat, text: `${ques} ${ans}`.toLowerCase(), el, btn };
  });
  list.append(...items.map((x) => x.el), empty);
  const paint = () => {
    chips.replaceChildren(...TOPICS().map(([id, name, ico]) => h("button", { type: "button", class: `fq-chip${topic === id ? " on" : ""}`, "aria-pressed": String(topic === id), onclick: () => { topic = id; open = -1; paint(); } }, icon(ico), name)));
    let shown = 0;
    items.forEach((x, k) => {
      const ok = (topic === "all" || x.cat === topic) && (!q || x.text.includes(q));
      x.el.hidden = !ok; if (ok) shown++;
      const on = k === open && ok;
      x.el.classList.toggle("open", on); x.btn.setAttribute("aria-expanded", String(on));
    });
    empty.hidden = shown > 0;
  };
  field.addEventListener("input", () => { q = field.value.trim().toLowerCase(); open = -1; paint(); });
  paint();
  const wrap = h("div", { class: "faq2" }, h("div", { class: "fq-bar" }, h("label", { class: "fq-find" }, icon("search"), field), chips), list);
  whenSeen(wrap, { threshold: 0.15 });
  return wrap;
}

// "Cara membayar": four steps on a line. The line fills as the steps play by themselves (until you tap one); each step shows what to do, with its own
// button, and the second one types the message for WhatsApp.
function paySteps({ go }) {
  const msg = t("Salam, saya mahu naik taraf pakej ke {name} (RM{price}). Pautan majlis: …", { name: PAID_PLANS[0].name, price: PAID_PLANS[0].priceRM });
  const STEPS = () => [
    ["plus", t("Cipta majlis"), t("Cipta majlis percuma dahulu.")],
    ["whatsapp", t("WhatsApp kami"), t("WhatsApp kami di {phone} dengan pautan majlis dan pakej yang anda pilih.", { phone: phoneLabel })],
    ["link", t("Bayar"), t("Buat pindahan bank. Kami hantar butiran akaun melalui WhatsApp.")],
    ["check", t("Siap"), t("Kami aktifkan pakej dan anda menerima e-mel.")]
  ];
  const S = STEPS();
  let cur = 0; let auto = true; let timer = 0; let typer = 0;
  const fill = h("i", { class: "pz-fill" });
  const nodes = S.map(([ico, name], k) => h("button", { type: "button", class: "pz-node", "aria-label": `${t("Langkah")} ${k + 1}: ${name}`, onclick: () => { auto = false; clearInterval(timer); show(k); } }, h("span", { class: "pz-dot" }, icon(ico)), h("span", { class: "pz-name" }, h("small", {}, `${t("Langkah")} ${k + 1}`), name)));
  const track = h("div", { class: "pz-track" }, h("i", { class: "pz-line" }), fill, ...nodes);
  const bubble = h("p", { class: "pz-bubble", hidden: true }, h("span", { class: "pz-typed" }), h("i", { class: "pz-caret" }));
  const bigIco = h("span", { class: "pz-big" });
  const title = h("h3", {}); const text = h("p", { class: "pz-text" });
  const acts = h("div", { class: "pz-acts" });
  const copyBtn = h("button", { type: "button", class: "btn light big", onclick: async () => { try { await navigator.clipboard.writeText(phoneLabel.replace(/\D/g, "")); } catch { /* the number can still be read */ } toast(t("Nombor disalin"), "copy"); } }, icon("copy"), t("Salin nombor"));
  const waBtn = h("a", { class: "btn primary big", href: whatsappLink("Salam, saya mahu tanya tentang pakej Warkah Kenang."), target: "_blank", rel: "noopener" }, icon("whatsapp"), `WhatsApp ${phoneLabel}`);
  const panel = h("div", { class: "pz-panel", "aria-live": "polite" }, bigIco, h("div", { class: "pz-copy" }, title, text, bubble, acts));
  const typeIt = () => {
    clearInterval(typer); const out = bubble.querySelector(".pz-typed"); out.textContent = "";
    if (reducedMotion()) { out.textContent = msg; return; }
    let n = 0; typer = setInterval(() => { out.textContent = msg.slice(0, ++n); if (n >= msg.length) clearInterval(typer); }, 28);
  };
  function show(k) {
    cur = k;
    nodes.forEach((n, i) => { n.classList.toggle("on", i === k); n.classList.toggle("done", i < k); n.setAttribute("aria-current", i === k ? "step" : "false"); });
    fill.style.transform = `scaleX(${k / (S.length - 1)})`;
    bigIco.replaceChildren(icon(S[k][0])); title.textContent = S[k][1]; text.textContent = S[k][2];
    bubble.hidden = k !== 1; if (k === 1) typeIt(); else clearInterval(typer);
    acts.replaceChildren(...(k === 0 ? [cta(go, t("Cipta majlis percuma"), "/app", "btn primary big")] : k === 1 ? [waBtn, copyBtn] : []));
    panel.classList.remove("swap"); void panel.offsetWidth; panel.classList.add("swap");
  }
  show(0);
  const wrap = h("div", { class: "pz" }, track, panel);
  const stop = () => { clearInterval(timer); clearInterval(typer); };
  if (!reducedMotion() && typeof IntersectionObserver === "function") {
    const io = new IntersectionObserver((e) => { if (!auto) return; clearInterval(timer); if (e.some((x) => x.isIntersecting)) timer = setInterval(() => { if (!document.contains(wrap)) { stop(); io.disconnect(); return; } show((cur + 1) % S.length); }, 4200); }, { threshold: 0.5 });
    io.observe(wrap);
  }
  whenSeen(wrap, { threshold: 0.2 });
  return wrap;
}

export function pricing(ctx) {
  const { go } = ctx;
  setPageMeta("Harga: Warkah Kenang", t("Pilih satu atau dua majlis dengan ciri berbayar yang sama. Harga bermula RM{price}, sekali bayar. Demo dan majlis percuma tersedia.", { price: PAID_PLANS[0].priceRM }));
  return h("div", { class: "site-page pricing-page" },
    siteHeader(ctx, "harga"),
    section("", "page-top", h("div", { class: "site-title" }, h("p", { class: "eyebrow" }, t("Harga")),
      h("h1", {}, t("Satu majlis atau dua majlis?")),
      h("p", { class: "site-lead" }, t("Kedua-dua pakej berbayar mempunyai ciri yang sama. Pilih mengikut bilangan majlis.")),
      h("div", { class: "pricing-actions" }, cta(go, t("Cuba demo"), "/demo?welcome", "btn light"), cta(go, t("Cipta majlis percuma"), "/app", "btn primary"))),
      planGrid(ctx)),
    section("paid-features", "", heading(t("Dalam kedua-dua pakej berbayar"), t("Semua ciri, tanpa perlu memilih antara ciri")), paidFeatures()),
    section("", "tint", heading(t("Sebelum memilih"), t("Demo atau majlis percuma?")), accessChoices(ctx)),
    section("", "", heading(t("Perbandingan"), t("Semak butiran sebelum membuat keputusan")), compareTable(),
      h("h3", { class: "inc-h" }, t("Termasuk dalam semua majlis sebenar")), h("ul", { class: "inc" }, INCLUDED().map((line) => h("li", {}, icon("check"), line)))),
    section("", "tint", heading(t("Cara membayar"), t("Cipta dahulu, naik taraf apabila bersedia"), t("Pembayaran pakej buat masa ini melalui WhatsApp dan pindahan bank. Kami mengaktifkan pakej selepas pembayaran diterima.")),
      h("p", { class: "pricing-upgrade" }, t("Pautan dan kenangan yang masih disimpan dikekalkan apabila anda menaik taraf majlis sedia ada. Contoh Satu Majlis ke Dua Majlis: tambah RM{n}. Semak tawaran dalam akaun anda untuk jumlah sebenar.", { n: upgradePriceRM("foto", "penuh") })), paySteps(ctx)),
    section("", "", heading(t("Soalan lazim"), t("Sebelum anda mula")), faqList()),
    siteFooter(ctx));
}
