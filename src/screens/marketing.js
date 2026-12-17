import { floatingContact } from "../lib/floating-contact.js";
import { contactLinks } from "../lib/contact-links.js";
import locationSvg from "../assets/contact/location.svg?raw";
import BUSINESS from "../../shared/business.json";
import { POLICY_ROUTES } from "../lib/policy-routes.js";
import { socialLinks } from "../lib/social-links.js";
import { h, icon, toast } from "../lib/dom.js";
import { langSwitch, t } from "../lib/i18n.js";
import { PRICING, PAID_PLANS, FREE_PLAN, upgradePriceRM } from "../lib/pricing.js";
import { phoneLabel, setPageMeta, whatsappLink } from "../lib/site.js";
import { reducedMotion, whenSeen } from "../lib/motion.js";
import { brandLock } from "../lib/brand.js";
import { roughMark } from "../lib/rough-notes.js";

// The public pages: the home page (/) and the pricing page (/harga). They sell Warkah Kenang to couples; the couple's sign-up
// and everything after it is at /app. Copy is Malay with English through t() (the switch in the top bar), like the guest pages.

// A same-page link. "/#cara" goes to the home page and scrolls to the section with that id.
const link = (go, href, ...kids) => h("a", { href, onclick: (e) => {
  if (e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  const [path, hash] = href.split("#");
  const same = (path || "/") === location.pathname;
  if (!same) go(path || "/");
  if (hash) {
    if(same && location.hash!==`#${hash}`)history.pushState(history.state,"",`${path || "/"}#${hash}`);
    window.dispatchEvent(new CustomEvent("warkah:marketing-surface",{detail:hash}));
    scrollToId(hash, same);
  }
} }, ...kids);
// Scrolls to a section a little below the top bar; on another page it waits (up to 3 s) for the section to be drawn.
function scrollToId(id, smooth, tries = 0) {
  const el = document.getElementById(id);
  if (el) { window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 54, behavior: smooth && !reducedMotion() ? "smooth" : "auto" }); return; }
  if (tries < 60) setTimeout(() => scrollToId(id, smooth, tries + 1), 50);
}
// The main button: the seal presses beside the label for a moment, then the page opens (at once with reduced motion).
const cta = (go, label, href = "/app", cls = "btn cream big") => h("a", { class: cls, href, ...(href.startsWith("/demo") ? { target: "_blank", rel: "noopener" } : {}), onclick: (e) => {
  if (href.startsWith("/demo") || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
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
  const links = [["/#how", "qr", t("Cara"), "how"], ["/#wall", "photo", t("Galeri"), "wall"], ["/#tv", "tv", t("Skrin majlis"), "tv"]];
  const burger = h("button", { type: "button", class: "site-burger", "aria-label": t("Menu"), "aria-expanded": "false", "aria-controls": "site-menu" }, h("i"), h("i"), h("i"));
  const menu = h("div", { class: "site-menu", id: "site-menu", hidden: true });
  const closeMenu = () => { burger.setAttribute("aria-expanded", "false"); head.classList.remove("menu-open"); document.body.classList.remove("noscroll"); setTimeout(() => { if (!head.classList.contains("menu-open")) menu.hidden = true; }, 320); };
  const openMenu = () => { menu.hidden = false; void menu.offsetWidth; burger.setAttribute("aria-expanded", "true"); head.classList.add("menu-open"); document.body.classList.add("noscroll"); };
  burger.addEventListener("click", () => (head.classList.contains("menu-open") ? closeMenu() : openMenu()));
  const mlink = (href, ico, label, key, k) => { const a = link(go, href, h("span", { class: "sm-ic" }, icon(ico)), h("span", {}, label)); a.style.setProperty("--i", String(k)); a.addEventListener("click", closeMenu, true); if (key) a.dataset.nav = key; return a; };
  menu.append(
    ...links.map(([href, ico, label, key], k) => mlink(href, ico, label, key, k)),
    mlink("/harga", "calendar", t("Harga"), null, 3),
    h("div", { class: "sm-row", style: "--i:4" }, h("span", { class: "sm-lang" }, langSwitch(rerender))),
    h("a", { class: "sm-cta", href: "/app", style: "--i:5", onclick: (e) => { e.preventDefault(); closeMenu(); go("/app"); } }, icon("plus"), t("Cipta majlis percuma")),
    h("a", { class: "sm-login", href: "/app?intent=signin", style: "--i:6", onclick: (e) => { e.preventDefault(); closeMenu(); go("/app?intent=signin"); } }, icon("user"), t("Log masuk")));
  const bar = h("div", { class: "site-wrap site-bar" },
    link(go, "/", brandLock("maroon", "Warkah Kenang")),
    h("nav", { class: "site-nav", "aria-label": t("Menu utama") },
      ...links.map(([href,ico,label,key])=>item(href,ico,label,key)),
      h("a", { href: "/harga", class: current === "harga" ? "on" : "", onclick: (e) => { e.preventDefault(); go("/harga"); } }, icon("calendar"), h("span", {}, t("Harga")))),
    h("div", { class: "site-actions" },
      h("span", { class: "site-lang" }, langSwitch(rerender)),
      h("a", { class: "site-new", href: "/app", onclick: (e) => { e.preventDefault(); go("/app"); } }, icon("plus"), t("Cipta majlis percuma")),
      h("a", { class: "site-login", href: "/app?intent=signin", onclick: (e) => { e.preventDefault(); go("/app?intent=signin"); } }, icon("user"), t("Log masuk"))),
    burger);
  const line = h("i", { class: "site-prog", "aria-hidden": "true" });
  const head = h("header", { class: `site-head wk-ui wk-market-header${onHome ? " on-home" : ""}` }, bar, line, menu);
  const onKey = (e) => { if (e.key === "Escape" && head.classList.contains("menu-open")) { closeMenu(); burger.focus(); } };
  head.addEventListener("keydown", onKey);
  head.cleanup = () => { removeEventListener("scroll", onScroll); document.body.classList.remove("noscroll"); };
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

export function siteFooter({ go, rerender }) {
  const contact=floatingContact();
  const footer=h("footer", { class: "site-foot wk-ui wk-market-footer" },
    h("div", { class: "site-wrap foot-grid" },
      h("div", {},
        h("div", {class:"foot-brand"},
          brandLock("maroon", "warkah."),
          h("p", {class:"foot-brand-by"}, `by ${BUSINESS.name}`)),
        h("p", {}, t("Setiap jemputan, satu kenangan.")),socialLinks()),
      // Four columns, as on Warkah Kad: the brand, the site, the policies, and how to reach us
      h("nav", { "aria-label": t("Laman") }, h("strong", {}, t("Laman")),
        link(go, "/", t("Utama")), link(go, "/harga", t("Harga")), h("a", { href: "/demo?welcome", target: "_blank", rel: "noopener" }, t("Cuba demo"), " ↗"), link(go, "/app?intent=signin", t("Log Masuk"))),
      h("nav", { "aria-label": t("Terma & Polisi") }, h("strong", {}, t("Terma & Polisi")),
        link(go, POLICY_ROUTES.privacy, t("Notis Privasi")), link(go, POLICY_ROUTES.terms, t("Terma & Syarat")), link(go, POLICY_ROUTES.refund, t("Polisi Bayaran Balik"))),
      h("div", {}, h("strong", {}, t("Hubungi kami")),
        ...contactLinks(),
        h("p", { class: "wk-contact-link wk-contact-place" }, h("span", { class: "wk-contact-icon", "aria-hidden": "true", html: locationSvg }), h("span", { class: "wk-contact-value" }, BUSINESS.address)))),
    // The business behind Warkah, as on its SSM registration certificate. The year is the current one, so it never goes stale.
    h("div", { class: "site-wrap" }, h("div", { class: "foot-legal" },
      h("p", {}, `© ${new Date().getFullYear()} Warkah · ${BUSINESS.name} (${BUSINESS.registration} / ${BUSINESS.registrationAlternate})`))),contact.el);
  footer.cleanup=()=>contact.dispose();
  return footer;
}

const section = (id, cls, ...kids) => h("section", { class: `site-sec ${cls || ""}`, id: id || null }, h("div", { class: "site-wrap" }, ...kids));
const heading = (eyebrow, title, sub) => h("div", { class: "site-title" }, h("p", { class: "eyebrow" }, eyebrow), h("h2", {}, title), sub ? h("p", { class: "site-lead" }, sub) : null);

const FAQ = () => [
  ["guest", t("Adakah tetamu perlu memasang aplikasi?"), t("Tidak. Tetamu mengimbas kod QR dan terus menggunakan pelayar telefon. Tiada akaun dan tiada kata laluan.")],
  ["plan", t("Apakah beza demo dengan majlis percuma?"), t("Demo tanpa pendaftaran disimpan pada peranti ini sahaja. Majlis percuma ialah majlis sebenar dengan semua ciri, tetapi terhad kepada {n} kiriman keseluruhan dan akses {days} hari selepas majlis.", { n: FREE_PLAN.memoryCap, days: FREE_PLAN.days })],
  ["plan", t("Apakah beza Percuma dengan Premium?"), t("Kedua-duanya untuk satu majlis dengan semua ciri. Percuma: {n} kenangan dan {free} hari selepas majlis. Premium: tiada had kiriman pakej dan {paid} hari selepas majlis.", {n:FREE_PLAN.memoryCap,free:FREE_PLAN.days,paid:PAID_PLANS[0].days})],
  ["data", t("Berapa lama dinding aktif?"), t("Percuma aktif {free} hari selepas tarikh majlis. Premium aktif {paid} hari selepas tarikh majlis. Muat turun sebelum akses tamat; data dipadam mengikut jadual pembersihan.", { free: FREE_PLAN.days, paid: PAID_PLANS[0].days })],
  ["pay", t("Bagaimana membayar?"), t("Cipta majlis percuma dahulu. Pilih naik taraf dalam akaun, hubungi kami melalui WhatsApp dan buat pindahan bank menggunakan butiran yang kami berikan. Kami mengaktifkan pakej selepas pembayaran diterima.")],
  ["pay", t("Apa yang berlaku jika saya naik taraf?"), t("Naik taraf Percuma ke Premium ialah RM{n}, sekali bayar. Pautan dan kenangan yang masih disimpan kekal. Fail yang telah dipadam tidak dipulihkan dan suis kiriman yang ditutup kekal ditutup.", { n: upgradePriceRM("preview", "foto") })],
  ["plan", t("Boleh guna untuk majlis selain perkahwinan?"), t("Boleh. Semasa mencipta majlis, pilih jenisnya: perkahwinan, hari jadi, rumah terbuka, korporat, kesyukuran atau lain-lain. Halaman tetamu kelihatan sama untuk semua majlis dan anda memilih warnanya; perkataan seperti pengantin atau tuan rumah mengikut jenis majlis. Kuiz pasangan hanya untuk perkahwinan.")],
  ["guest", t("Siapa yang boleh melihat kenangan?"), t("Tetamu yang mempunyai akses ke dinding boleh melihat kiriman awam yang diluluskan. Tetapan kelulusan tuan rumah menentukan bila kiriman baharu muncul. Kiriman peribadi kekal untuk tuan rumah sahaja.")]
];

/* ---------- pricing: choose event count first, then inspect the shared features ---------- */
const eventCount = (n) => n === 1 ? t("1 majlis") : t("{n} majlis", { n });
const planAccess = (p) => t("{n} hari selepas tarikh setiap majlis", { n: p.days });
const priceLabel = (p) => p.priceRM === null ? t("Belum tersedia") : `RM${p.priceRM}`;

function planCard({ go }, p) {
  const free=p.id==="preview";
  return h("article",{class:`plan-card ${free?"":"featured"}`,"data-plan":p.id},
    h("span",{class:"plan-flag"},t(free?"Mula dengan majlis sebenar":"Lebih ruang untuk kenangan")),h("h3",{},t(p.name)),
    h("p",{class:"plan-price"},p.compareAtRM?h("s",{"aria-label":t("Harga rujukan")},"RM"+p.compareAtRM):null,h("strong",{},priceLabel(p)),h("small",{},t(free?"Tanpa bayaran":"sekali bayar"))),
    p.compareAtRM?h("p",{class:"pricing-note"},t("Harga rujukan RM{n}",{n:p.compareAtRM})):null,
    h("dl",{class:"paid-facts"},h("div",{},h("dt",{},t("Bilangan majlis")),h("dd",{},eventCount(p.events))),
      h("div",{},h("dt",{},t("Had kiriman keseluruhan")),h("dd",{},p.memoryCap==null?t("Tanpa had pakej"):t("{n} kenangan keseluruhan",{n:p.memoryCap}))),
      h("div",{},h("dt",{},t("Tempoh akses")),h("dd",{},planAccess(p)))),
    h("p",{class:"pricing-note"},t("Semua ciri yang disokong. Had saiz fail dan tempoh rakaman masih terpakai.")),
    cta(go,t(free?"Cipta majlis percuma":"Mula percuma, naik taraf kemudian"),"/app",free?"btn light":"btn primary"));
}
function planGrid(ctx) {
  return h("div",{class:"plan-wrap"},h("div",{class:"paid-grid wk-plan-two"},PRICING.map(p=>planCard(ctx,p))),
    h("p",{class:"pricing-note"},t("Mulakan dengan majlis percuma dalam akaun anda. Pilih pakej dan naik taraf apabila bersedia. Tiada langganan.")));
}

function paidFeatures() {
  const shared = (key) => PAID_PLANS.every((p) => p[key]);
  const lines = [
    t("Foto dan kapsyen"),
    t("Nota suara sehingga {n} saat", { n: Math.min(...PAID_PLANS.map((p) => p.voiceS)) }),
    shared("video") ? t("Video sehingga {n} saat", { n: Math.min(...PAID_PLANS.map((p) => p.videoS)) }) : null,
    PAID_PLANS.every((p) => p.frames === null) ? t("Pilihan bingkai penuh") : null,
    shared("boomerang") ? t("Boomerang") : null,
    shared("strip3") ? t("Jalur 1 hingga 6 gambar") : null,
    shared("zip") ? t("Muat turun ZIP") : null,
    shared("reel") ? t("Video sorotan majlis") : null
  ].filter(Boolean);
  return h("div", { class: "paid-shared" }, h("ul", { class: "inc" }, lines.map((line) => h("li", {}, icon("check"), line))),
    h("p", { class: "pricing-note" }, t("Bingkai yang dilihat tetamu mengikut pilihan tuan rumah. Tempoh akses dikira berasingan daripada tarikh setiap majlis.")));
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

export function pricingSummary(ctx) {
  return h("section",{class:"home-pricing site-wrap wk-ui"},h("h2",{},t("Mulakan percuma. Simpan lebih banyak kenangan dengan Premium.")),
    h("p",{},t("Satu majlis dalam setiap pelan. Semua ciri yang disokong, dengan had kiriman dan tempoh akses berbeza.")),
    planGrid(ctx),h("p",{},t("Bayaran melalui WhatsApp dan pindahan bank. Kami aktifkan Premium selepas pembayaran diterima.")),
    cta(ctx.go,t("Bandingkan pakej"),"/harga","btn light"));
}

const INCLUDED = () => [
  t("Kod QR dan standee sedia cetak"), t("Kelulusan kenangan oleh tuan rumah"), t("Reaksi dan komen tetamu"),
  t("Kuiz pasangan (perkahwinan) dan cabaran gambar"), t("Skrin persembahan di majlis"), t("Bahasa Melayu dan English"), t("Tiada aplikasi untuk tetamu")
];

// "Soalan lazim": a search box and topic chips narrow the list, and the questions open one at a time with a smooth slide.
export function faqList({ compact = false } = {}) {
  const TOPICS = () => [["all", t("Semua"), "seal"], ["guest", t("Tetamu"), "user"], ["pay", t("Bayaran"), "whatsapp"], ["plan", t("Pakej"), "calendar"], ["data", t("Data"), "download"]];
  let topic = "all"; let q = ""; let open = -1;
  const chips = h("div", { class: "fq-chips", role: "group", "aria-label": t("Topik") });
  const field = h("input", { class: "fq-search", type: "search", placeholder: t("Cari soalan…"), "aria-label": t("Cari soalan…"), autocomplete: "off" });
  const list = h("div", { class: "fq-list" });
  const empty = h("p", { class: "fq-empty", hidden: true }, t("Tiada soalan sepadan. WhatsApp kami dan kami bantu."));
  const items = FAQ().filter((_,i)=>!compact||i!==2).map(([cat, ques, ans], k) => {
    const body = h("div", { class: "fq-body", id: `faq-answer-${k}` }, h("div", {}, h("p", {}, ans)));
    const btn = h("button", { type: "button", class: "fq-q", "aria-controls": `faq-answer-${k}`, "aria-expanded": "false", onclick: () => { open = open === k ? -1 : k; paint(); } }, h("span", { class: "fq-ico" }, icon({ guest: "user", pay: "whatsapp", plan: "calendar", data: "download" }[cat])), h("span", { class: "fq-t" }, ques), h("span", { class: "fq-pm" }, icon("plus")));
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
  const wrap = h("div", { class: "faq2" }, compact ? null : h("div", { class: "fq-bar" }, h("label", { class: "fq-find" }, icon("search"), field), chips), list);
  wrap.cleanup = whenSeen(wrap, { threshold: 0.15 });
  return wrap;
}

// Manual payment illustration: select a step to see its guidance. Nothing is paid or activated here.
function paySteps({ go }) {
  const msg = t("Salam, saya mahu naik taraf pakej ke {name} (RM{price}). Pautan majlis: …", { name: PAID_PLANS[0].name, price: PAID_PLANS[0].priceRM });
  const STEPS = () => [
    ["plus", t("Cipta majlis"), t("Cipta majlis percuma dahulu.")],
    ["whatsapp", t("WhatsApp kami"), t("WhatsApp kami di {phone} dengan pautan majlis dan pakej yang anda pilih.", { phone: phoneLabel })],
    ["link", t("Bayar"), t("Buat pindahan bank. Kami hantar butiran akaun melalui WhatsApp.")],
    ["check", t("Siap"), t("Kami aktifkan pakej selepas pembayaran diterima.")]
  ];
  const S = STEPS();
  let typer = 0;
  const fill = h("i", { class: "pz-fill" });
  const nodes = S.map(([ico, name], k) => h("button", { type: "button", class: "pz-node", "aria-label": `${t("Langkah")} ${k + 1}: ${name}`, onclick: () => { show(k); } }, h("span", { class: "pz-dot" }, icon(ico)), h("span", { class: "pz-name" }, h("small", {}, `${t("Langkah")} ${k + 1}`), name)));
  const track = h("div", { class: "pz-track" }, h("i", { class: "pz-line" }), fill, ...nodes);
  const bubble = h("p", { class: "pz-bubble", hidden: true }, h("span", { class: "pz-typed" }), h("i", { class: "pz-caret" }));
  const bigIco = h("span", { class: "pz-big" });
  const title = h("h3", {}); const text = h("p", { class: "pz-text" });
  const acts = h("div", { class: "pz-acts" });
  const copyBtn = h("button", { type: "button", class: "btn light big", onclick: async () => { try { await navigator.clipboard.writeText(phoneLabel.replace(/\D/g, "")); } catch { if (copyBtn.isConnected) toast(t("Tidak dapat menyalin. Salin teks yang dipaparkan secara manual.")); return; } toast(t("Nombor disalin"), "copy"); } }, icon("copy"), t("Salin nombor"));
  const waBtn = h("a", { class: "btn primary big", href: whatsappLink("Salam, saya mahu tanya tentang pakej Warkah Kenang."), target: "_blank", rel: "noopener" }, icon("whatsapp"), `WhatsApp ${phoneLabel}`);
  const panel = h("div", { class: "pz-panel", "aria-live": "polite" }, bigIco, h("div", { class: "pz-copy" }, title, text, bubble, acts));
  const typeIt = () => {
    clearInterval(typer); const out = bubble.querySelector(".pz-typed"); out.textContent = "";
    if (reducedMotion()) { out.textContent = msg; return; }
    let n = 0; typer = setInterval(() => { out.textContent = msg.slice(0, ++n); if (n >= msg.length) clearInterval(typer); }, 28);
  };
  function show(k) {
    nodes.forEach((n, i) => { n.classList.toggle("on", i === k); n.classList.toggle("done", i < k); n.setAttribute("aria-current", i === k ? "step" : "false"); });
    fill.style.transform = `scaleX(${k / (S.length - 1)})`;
    bigIco.replaceChildren(icon(S[k][0])); title.textContent = S[k][1]; text.textContent = S[k][2];
    bubble.hidden = k !== 1; if (k === 1) typeIt(); else clearInterval(typer);
    acts.replaceChildren(...(k === 0 ? [cta(go, t("Cipta majlis percuma"), "/app", "btn primary big")] : k === 1 ? [waBtn, copyBtn] : []));
    panel.classList.remove("swap"); void panel.offsetWidth; panel.classList.add("swap");
  }
  show(0);
  const wrap = h("div", { class: "pz" }, track, panel);
  const stopSeen = whenSeen(wrap, { threshold: 0.2 });
  wrap.cleanup = () => { clearInterval(typer); stopSeen(); };
  return wrap;
}

export function pricing(ctx) {
  const { go } = ctx;
  setPageMeta("Harga: Warkah Kenang", t("Percuma atau Warkah Premium RM{price}, sekali bayar untuk satu majlis. Cuba demo tanpa pendaftaran.", { price: PAID_PLANS[0].priceRM }));
  const header = siteHeader(ctx, "harga");
  const payment = paySteps(ctx);
  const questions = faqList();
  const footer=siteFooter(ctx);
  const page = h("div", { class: "site-page pricing-page wk-market wk-ui wk-clean" },
    header,
    section("", "page-top", h("div", { class: "site-title pr-hero" }, h("p", { class: "eyebrow" }, t("Harga")),
      h("h1", {}, t("Mulakan percuma. Simpan lebih banyak kenangan dengan Premium.")),
      h("p", { class: "site-lead" }, t("Satu majlis dalam setiap pelan. Semua ciri yang disokong, dengan had kiriman dan tempoh akses berbeza.")),
      h("div", { class: "pricing-actions" }, cta(go, t("Cuba demo"), "/demo?welcome", "btn light"), cta(go, t("Cipta majlis percuma"), "/app", "btn primary")),
      h("ul", { class: "pr-trust" }, [["check", t("Tiada langganan")], ["user", t("Tiada aplikasi untuk tetamu")], ["whatsapp", t("Bayar melalui WhatsApp")]].map(([ico, line]) => h("li", {}, icon(ico), line)))),
      planGrid(ctx)),
    section("paid-features", "", heading(t("Dalam kedua-dua pelan"), t("Semua ciri, tanpa perlu memilih antara ciri")), paidFeatures()),
    section("", "tint", heading(t("Sebelum memilih"), t("Demo atau majlis percuma?")), accessChoices(ctx)),
    section("", "", heading(t("Perbandingan"), t("Semak butiran sebelum membuat keputusan")), compareTable(),
      h("h3", { class: "inc-h" }, t("Termasuk dalam semua majlis sebenar")), h("ul", { class: "inc" }, INCLUDED().map((line) => h("li", {}, icon("check"), line)))),
    section("", "tint", heading(t("Cara membayar"), t("Cipta dahulu, naik taraf apabila bersedia"), t("Pembayaran pakej buat masa ini melalui WhatsApp dan pindahan bank. Kami mengaktifkan pakej selepas pembayaran diterima.")),
      h("p", { class: "pricing-upgrade" }, t("Naik taraf Percuma ke Premium ialah RM{n}, sekali bayar. Pautan dan kenangan yang masih disimpan kekal. Fail yang telah dipadam tidak dipulihkan dan suis kiriman yang ditutup kekal ditutup.", { n: upgradePriceRM("preview", "foto") })), h("p", { class: "wk-market-note" }, t("Ilustrasi sahaja — tiada pembayaran atau pengaktifan berlaku di sini.")), payment),
    section("", "", heading(t("Soalan lazim"), t("Sebelum anda mula")), questions),
    footer);
  const marks=[...page.querySelectorAll(".plan-card.featured .plan-price")].flatMap(p=>[roughMark(p.querySelector("s"),{kind:"strike",color:"#8C2A20",padX:2,padY:0,width:1.8}),roughMark(p.querySelector("strong"),{kind:"circle",padX:14,padY:10,width:1.4,delay:350})]);
  page.cleanup = () => { header.cleanup?.(); payment.cleanup?.(); questions.cleanup?.(); footer.cleanup?.(); marks.forEach(fn=>fn()); };
  return page;
}
