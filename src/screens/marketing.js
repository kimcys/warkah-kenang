import { h, icon, toast } from "../lib/dom.js";
import { langSwitch, t } from "../lib/i18n.js";
import { PRICING, upgradePriceRM } from "../lib/pricing.js";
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
  ["data", t("Berapa lama dinding aktif?"), t("Pakej percuma: 3 hari. Warkah Satu Majlis dan Dua Majlis: 14 hari selepas tarikh majlis (bagi setiap majlis). Selepas itu semua kenangan dipadam, jadi muat turun yang anda mahu sebelum tarikh itu. Kami akan menghantar peringatan e-mel.")],
  ["pay", t("Bagaimana membayar?"), t("Mulakan dengan pakej percuma. Apabila mahu naik taraf, tekan butang di akaun anda dan hubungi kami di WhatsApp. Kami aktifkan pakej selepas pembayaran diterima. Pembayaran dalam talian akan dibuka kemudian.")],
  ["pay", t("Apa yang berlaku jika saya naik taraf?"), t("Anda hanya membayar beza harga. Contohnya, dari Satu Majlis ke Dua Majlis ialah RM{n}.", { n: upgradePriceRM("foto", "penuh") })],
  ["guest", t("Siapa yang boleh melihat kenangan?"), t("Kenangan yang anda luluskan muncul di dinding majlis, yang dikongsi melalui kod QR. Anda boleh menyembunyikan apa-apa kenangan bila-bila masa.")],
  ["plan", t("Berapa banyak majlis boleh saya cipta?"), t("Warkah Satu Majlis untuk satu majlis. Warkah Dua Majlis untuk dua majlis, contohnya akad dan resepsi, dan setiap satu mendapat tempoh dinding sendiri. Semua ciri sama.")]
];

/* ---------- pricing ---------- */
const num = (n) => String(n);
const planBlurb = {
  preview: () => t("Cuba sendiri sebelum membayar."),
  foto: () => t("Semua ciri, untuk satu majlis."),
  penuh: () => t("Semua ciri yang sama, untuk dua majlis.")
};
// each line of a package: an icon, the line, and what it means (shown when it is tapped or hovered)
const planLines = (p) => [
  p.photoCap == null ? ["photo", t("Gambar tanpa had"), t("Tetamu boleh menghantar seberapa banyak gambar.")] : ["photo", t("Sehingga {n} gambar", { n: p.photoCap }), t("Video dan boomerang tidak dikira dalam had gambar.")],
  ["voice", t("Nota suara sehingga {n} saat", { n: p.voiceS }), t("Tetamu rakam terus dari telefon, tanpa aplikasi.")],
  p.videoS ? ["video", t("Video sehingga {n} saat", { n: p.videoS }), t("Setiap video terus dari kamera telefon.")] : null,
  p.events > 1 ? ["calendar", t("{n} majlis", { n: p.events }), t("Contohnya nikah dan resepsi, masing-masing dengan dinding sendiri.")] : ["calendar", t("1 majlis"), t("Satu dinding untuk satu majlis.")],
  ["clock", p.events > 1 ? t("Dinding aktif {n} hari selepas setiap majlis", { n: p.days }) : t("Dinding aktif {n} hari selepas majlis", { n: p.days }), t("Selepas itu semua kenangan dipadam. Muat turun sebelum itu.")],
  p.boomerang ? ["boomerang", t("Boomerang"), t("Klip pendek yang bermain ke depan dan ke belakang.")] : null,
  p.strip3 ? ["strip", t("Jalur 1 hingga 6 gambar"), t("Pilih susun atur jalur, dari 1 hingga 6 gambar.")] : null,
  p.zip ? ["download", t("ZIP semua kenangan dan video sorotan"), t("Semua gambar, video dan suara dalam satu fail, dan video pendek kenangan terbaik.")] : null
].filter(Boolean);

function planLine([ico, text, tip]) {
  const more = h("span", { class: "plan-tip", hidden: true }, tip);
  const row = h("button", { type: "button", class: "plan-line", "aria-expanded": "false", onclick: () => { const open = more.hidden; more.hidden = !open; row.setAttribute("aria-expanded", String(open)); } }, icon(ico), h("span", {}, text));
  return h("li", {}, row, more);
}

function planCard({ go }, p, { featured }) {
  return h("article", { class: `plan-card${featured ? " featured" : ""}` },
    featured ? h("span", { class: "plan-flag" }, t("Disyorkan")) : null,
    h("h3", {}, p.name),
    h("p", { class: "plan-price" }, p.listRM ? h("s", { class: "plan-was", "aria-label": `${t("Harga biasa")} RM${p.listRM}` }, `RM${p.listRM}`) : null, p.priceRM === 0 ? t("Percuma") : `RM${p.priceRM}`, p.priceRM ? h("small", {}, ` ${t("sekali bayar")}`) : null),
    p.listRM ? h("span", { class: "plan-launch" }, icon("seal"), t("Harga pelancaran")) : null,
    h("p", { class: "plan-blurb" }, planBlurb[p.id]()),
    h("ul", {}, planLines(p).map(planLine)),
    cta(go, p.priceRM === 0 ? t("Mula percuma") : t("Mula percuma, naik taraf kemudian"), "/app", featured ? "btn primary" : "btn light"));
}

// "Berapa majlis?": one or two. It moves the recommendation to the package that fits.
function planGrid(ctx) {
  let events = 1;
  const grid = h("div", { class: "plan-grid" });
  const pick = h("div", { class: "plan-pick", role: "group", "aria-label": t("Berapa majlis?") }, h("span", {}, t("Berapa majlis?")));
  const draw = () => {
    pick.replaceChildren(h("span", {}, t("Berapa majlis?")), ...[1, 2].map((n) => h("button", { type: "button", class: events === n ? "on" : "", "aria-pressed": String(events === n), onclick: () => { events = n; draw(); } }, String(n))));
    grid.replaceChildren(...PRICING.map((p) => planCard(ctx, p, { featured: p.id === (events === 2 ? "penuh" : "foto") })));
  };
  draw();
  return h("div", { class: "plan-wrap" }, pick, grid);
}

function compareTable() {
  const yes = h("span", { class: "yes", role: "img", "aria-label": t("Ya") }, icon("check"));
  const no = h("span", { class: "no", role: "img", "aria-label": t("Tiada") }, "–");
  const rows = [
    [t("Harga"), (p) => (p.priceRM === 0 ? t("Percuma") : p.listRM ? h("span", {}, h("s", { class: "plan-was" }, `RM${p.listRM}`), `RM${p.priceRM}`) : `RM${p.priceRM}`)],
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
  return h("div", { class: "cmp-wrap", tabindex: "0", role: "region", "aria-label": t("Perbandingan pakej") }, h("table", { class: "cmp" },
    h("caption", { class: "sr" }, t("Perbandingan pakej")),
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, ""), PRICING.map((p) => h("th", { scope: "col" }, p.name)))),
    h("tbody", {}, rows.map(([label, cell]) => h("tr", {}, h("th", { scope: "row" }, label), PRICING.map((p) => h("td", {}, cell(p))))))));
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
  const msg = t("Salam, saya mahu naik taraf pakej ke Warkah Satu Majlis (RM79). Pautan majlis: …");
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
  setPageMeta("Harga: Warkah Kenang", t("Kenang Percuma, Warkah Satu Majlis RM79 dan Warkah Dua Majlis RM149. Bayar sekali, tiada langganan."));
  return h("div", { class: "site-page" },
    siteHeader(ctx, "harga"),
    section("", "page-top", heading(t("Harga"), t("Bayar sekali, tiada langganan"), t("Mula dengan pakej percuma. Naik taraf bila-bila dan hanya bayar beza harga.")),
      planGrid(ctx)),
    section("", "tint", heading(t("Perbandingan"), t("Apa yang termasuk dalam setiap pakej")), compareTable(),
      h("h3", { class: "inc-h" }, t("Termasuk dalam semua pakej")),
      h("ul", { class: "inc" }, INCLUDED().map((l) => h("li", {}, icon("check"), l)))),
    section("", "", heading(t("Cara membayar"), t("Mudah dan jelas"), t("Pembayaran dalam talian akan dibuka kemudian. Sekarang, kami aktifkan pakej anda selepas pembayaran diterima melalui WhatsApp.")), paySteps(ctx)),
    section("", "tint", heading(t("Soalan lazim"), t("Sebelum anda mula")), faqList()),
    siteFooter(ctx));
}
