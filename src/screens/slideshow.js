import { displayNames } from "../lib/names.js";
import { venueCard } from '../lib/venue-card.js';
import { venuePublic } from '../lib/venue-reading.js';
import { memoryCard } from '../lib/memory-card.js';
import { reducedMotion } from '../lib/motion.js';
import { managementReturnPath } from "../lib/dashboard-navigation.js";
import { browserSetupStorage, saveSetup, setupLinks, tvFingerprint } from "../lib/setup-progress.js";
import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { printQr } from "../lib/qr.js";
import { kenangUrl } from "../lib/events.js";
import { t } from "../lib/i18n.js";
import { sitePhoto } from "../lib/site-photos.js";
import { tvTable, fitStage } from "../lib/tv-table.js";
import { tvArrival } from "../lib/tv-arrival.js";
import { play, soundSwitch } from "../lib/sound.js";
import { toneOf } from "../lib/frames.js";
import { totalReactions, REACTIONS, LEGACY_REACTIONS } from "../lib/reactions.js";
import { captionOverlay } from "../lib/captions.js";
import { ago } from "../lib/time.js";
import { musicEmbed, normalizeWall, parseYouTube } from "../lib/wall.js";

// Full-screen live wall for a TV / projector at the reception (16:9). Two layouts the couple picks in the dashboard: one memory at a
// time (the picture on one side, the words on the other) or a gallery where tiles change one by one. New memories jump the queue, a
// line says who just added what, and every hour the most-reacted memory of the hour gets a slide of its own. One tap on "Mula" goes
// fullscreen, keeps the screen awake and starts the music (browsers only allow sound and fullscreen after a tap).
const HIGHLIGHT_SECONDS = 11;
const CLIP_SECONDS = 9;
const TILES = 6;
const IDLE_MS = 3000;
const POLL_MS = 5000;
const HOUR = 3600000;
const MY = 8 * HOUR;   // Malaysia time
const hourKey = (ms = Date.now()) => Math.floor((ms + MY) / HOUR);
const hourText = (key) => { const hr = ((key % 24) + 24) % 24; return `${hr % 12 || 12}${hr < 12 ? "am" : "pm"}`; };

const doing = (m) => {
  const name = m.name || t("Tetamu");
  if (m.type === "photo" || m.type === "strip") return t("{name} menambah gambar", { name });
  if (m.type === "video" || m.type === "boomerang") return t("{name} menambah video", { name });
  if (m.type === "voice") return t("{name} merakam nota suara", { name });
  return t("{name} menulis ucapan", { name });
};
const reactPills = (m) => [...REACTIONS, ...LEGACY_REACTIONS].filter((e) => m.reactions?.[e]).map((e) => h("span", {}, `${e} ${m.reactions[e]}`));

export function slideshow({ event, slug, go, mount }) {
  saveSetup(browserSetupStorage(), slug, { tvOpenedAt: Date.now() });
  const wall = normalizeWall(event.wall);
  const SECONDS = wall.seconds;
  const stage = h("div", { class: "stage" });
  const progress = h("i", {});
  const ticker = h("p", { class: "ticker", "aria-live": "polite" });
  const qr = h("img", { class: "qr", alt: t("Kod QR"), width: 96, height: 96 });
  printQr(kenangUrl(slug), 480).then((u) => (qr.src = u));
  let items = [];
  let seen = new Set();
  let queue = [];
  let highlights = [];
  let recent = [];          // newest first: { text, at }
  let tickAt = 0;
  let lastHour = hourKey();
  let timer,cycleAt=0;
  const extend=seconds=>{if(disposed||!started)return;clearTimeout(timer);timer=setTimeout(next,Math.max(0,seconds*1000-(performance.now()-cycleAt)));run(seconds);};
  let poll;
  let tick;
  let started = false,disposed=false,currentCard=null,loaded=false;
  const releaseCard=()=>{currentCard?.dispose();currentCard=null;};
  let idleTimer;
  let wakeLock = null;
  const tiles = [];            // gallery: the cells, each remembering which memory it shows
  let gallery = null;
  let swapAt = 0;
  let table = null;            // the table of prints (layout "meja")
  let arriving = null;         // the arrival that is playing, if any
  let shownCount = null;       // the count in the corner: goes up by one as each arrival settles
  const countEl = h("span", { class: "tv-count" });
  const paintCount = () => { countEl.textContent = shownCount == null ? "" : t("{n} kenangan", { n: shownCount }); };
  const tableOn = () => wall.layout === "meja";
  const pool = () => (wall.showWishes ? items : items.filter((m) => m.type !== "message"));
  const galleryOn = () => wall.layout === "galeri" && pool().length >= 3;

  const showCard=(m,badge='')=>{
    releaseCard();tiles.splice(0).forEach(cell=>cell.card?.dispose());gallery=null;const at=performance.now();
    const schedule=seconds=>{if(disposed||!started)return;clearTimeout(timer);timer=setTimeout(next,Math.max(0,seconds*1000-(performance.now()-at)));run(seconds);};
    currentCard=venueCard(m,{event,seconds:SECONDS,highlight:Boolean(badge),onDuration:schedule});
    const node=h('div',{class:'slide in wk-venue-feature'},badge?h('p',{class:'sbadge'},badge):null,currentCard.el);
    stage.replaceChildren(node);schedule(currentCard.dwell);
  };

  const run = (seconds) => { progress.style.animation = "none"; void progress.offsetWidth; if(!reducedMotion())progress.style.animation = `fill ${seconds}s linear forwards`; };

  // A memory arriving: the envelope opens and it comes out (see src/lib/tv-arrival.js). On the table it is then laid on a free place; on the
  // other layouts it fades away and the slides carry on.
  const arrive = (m, badge) => {
    clearTimeout(timer);releaseCard();
    const slot = table ? table.reserve() : null;
    root.classList.add("arriving"); table?.el.classList.add("dim");
    const a = tvArrival({ m, event, badge, target: slot, onSettle: () => {
      if (slot) table.reveal(slot.index, m);
      table?.el.classList.remove("dim"); root.classList.remove("arriving");
      paintCount();
    } });
    arriving = a;a.memoryId=m.id;
    root.append(a.el);
    a.run().then(() => { if(disposed)return;arriving = null; root.classList.remove("arriving");
      if(!items.some(item=>item.id===m.id)){next();return;}
      if(table){releaseCard();cycleAt=performance.now();currentCard=venueCard(m,{event,seconds:SECONDS,onDuration:extend,pageLimit:85});stage.querySelector('.wk-venue-table-reading')?.remove();stage.append(h('aside',{class:'wk-venue-table-reading'},currentCard.el));extend(currentCard.dwell);}
      else showCard(m,badge);
    });
  };

  // layout "meja": the prints lie on a table; one changes now and then, and a new memory arrives with the envelope
  const nextTable = () => {
    if (arriving) return;
    if (!table) {
      table = tvTable({render:m=>{const card=memoryCard({...m,message:m.type==="message"?m.message:""},{event,size:"thumb"});card.el.inert=true;if(card.media){card.media.muted=true;card.media.controls=false;if(card.media.tagName==='AUDIO')card.media.remove();}return card;}});
      stage.className = "stage meja";
      stage.replaceChildren(table.el);
      requestAnimationFrame(() => fitStage(table.stage, table.el));
      addEventListener("resize", onResize);
      table.fill(pool(), { drop: true });
    }
    const star = highlights.shift();
    const fresh = star ? null : takeFresh();
    const m = star ? star.m : fresh;
    if (m) { arrive(m, star ? `⭐ ${t("Pilihan jam {hour}", { hour: hourText(star.hour) })}` : ""); return; }
    table.fill(pool());
    table.swap(pool());
    releaseCard();
    const selected=pool()[swapAt++%Math.max(1,pool().length)];
    let wait=Math.max(6,SECONDS);
    cycleAt=performance.now();
    if(selected){currentCard=venueCard(selected,{event,seconds:SECONDS,onDuration:extend,pageLimit:85});wait=Math.max(wait,currentCard.dwell);const reading=h('aside',{class:'wk-venue-table-reading'},currentCard.el);stage.querySelector('.wk-venue-table-reading')?.remove();stage.append(reading);}

    clearTimeout(timer); timer = setTimeout(next, wait * 1000); run(wait);
  };
  const onResize = () => { if (table) fitStage(table.stage, table.el); };

  const next = () => {
    if (!started||disposed) return;
    if (tableOn()) return nextTable();
    if (arriving) return;
    if (!pool().length) {
      stage.replaceChildren(h("div", { class: "slide empty in" }, h("p", { class: "squote" }, t("Imbas kod QR untuk meninggalkan kenangan")), h("p", { class: "sname" }, event.hashtag || "")));
      clearTimeout(timer); timer = setTimeout(next, SECONDS * 1000); run(SECONDS);
      return;
    }
    let m;
    let badge = "";
    const star = highlights.shift();
    if (!star && galleryOn()) return nextGallery();
    const fresh = star ? null : takeFresh();
    if (star) { m = star.m; badge = `⭐ ${t("Pilihan jam {hour}", { hour: hourText(star.hour) })}`; }
    else if (fresh) { arrive(fresh, ""); return; }
    else { const all = pool(); m = all[Math.floor(Math.random() * all.length)]; }
    showCard(m,badge);
  };

  // the next memory that arrived since the last slide, skipping wishes when the couple hid them
  const takeFresh = () => {
    while (queue.length) { const m = queue.shift(); if (wall.showWishes || m.type !== "message") return m; }
    return null;
  };

  const fillTile=(cell,m)=>{
    cell.card?.dispose();cell.card=venueCard(m,{event,seconds:SECONDS,pageLimit:55,onDuration:seconds=>{cell.wait=seconds;extend(Math.max(SECONDS,...tiles.map(c=>c.wait||0)));}});cell.el.className='gtile in wk-venue-tile';cell.el.replaceChildren(cell.card.el);cell.id=m.id;cell.wait=cell.card.dwell;
  };
  // gallery: change one tile per beat (new memories first), so the wall is always moving but never all at once
  const nextGallery = () => {
    cycleAt=performance.now();
    if (!gallery) { gallery = h("div", { class: "gallery" }); for (let i = 0; i < TILES; i++) { const cell = { el: h("div", { class: "gtile" }), id: null }; tiles.push(cell); gallery.append(cell.el); } }
    if (stage.firstChild !== gallery) stage.replaceChildren(gallery);
    const all = pool();
    const shown = new Set(tiles.map((c) => c.id));
    const empty = tiles.filter((c) => !c.id || !all.some((m) => m.id === c.id));
    if (empty.length) {
      // first fill (or tiles whose memory is gone): photos first, so the wall looks full at once
      const spare = all.filter((m) => !shown.has(m.id)).sort((a, b) => (b.type === "photo") - (a.type === "photo"));
      for (const cell of empty) { const m = spare.shift(); if (m) { fillTile(cell, m); shown.add(m.id); } }
    } else {
      const cell = tiles[swapAt++ % tiles.length];
      const fresh = takeFresh();
      const options = all.filter((m) => !shown.has(m.id));
      const m = fresh || (options.length ? options[Math.floor(Math.random() * options.length)] : all[Math.floor(Math.random() * all.length)]);
      fillTile(cell, m);
    }
    clearTimeout(timer); const wait=Math.max(SECONDS,...tiles.map(c=>c.wait||0));timer = setTimeout(next, wait * 1000); run(wait);
  };

  const drawTicker = () => {
    if (!wall.showTicker) return;
    if (offline) return; // the quiet "no connection" note stays until the signal is back
    if (!recent.length) { ticker.textContent = ""; return; }
    const r = recent[tickAt++ % recent.length];
    ticker.textContent = `${r.text} · ${ago(r.at)}`;
  };

  // If the connection drops the wall keeps showing what it already has, with one quiet line saying so, and picks up again by itself.
  let offline = false,loadGeneration=0;
  const refresh = async () => {
    let list;const generation=++loadGeneration;
    try { list = venuePublic(await getStore().listMemories(slug, { status: "approved" }));if(disposed||generation!==loadGeneration)return; } catch {if(disposed||generation!==loadGeneration)return; offline = true; ticker.textContent = t("Tiada sambungan. Memaparkan kenangan yang sudah dimuatkan."); return; }
    if (offline) { offline = false; ticker.textContent = ""; }
    const firstLoad = !loaded;loaded=true; // what is already on the wall when it opens is not "new": only later arrivals get the envelope
    for (const m of list) {
      if (seen.has(m.id)) continue;
      if (!firstLoad) queue.push(m);
      seen.add(m.id);
    }
    const allowed=new Set(list.map(m=>m.id));
    queue=queue.filter(m=>allowed.has(m.id));highlights=highlights.filter(x=>allowed.has(x.m.id));
    if(arriving&&!allowed.has(arriving.memoryId)){arriving.skip();arriving.el.remove();arriving=null;}
    if(stage.querySelector('[data-memory-id]')&&[...stage.querySelectorAll('[data-memory-id]')].some(el=>!allowed.has(el.dataset.memoryId))){releaseCard();table?.dispose();table=null;gallery=null;tiles.splice(0).forEach(c=>c.card?.dispose());stage.replaceChildren();}
    items = list;
    shownCount=list.length;paintCount();
    recent = [...list].filter((m) => m.source !== "couple").sort((a, b) => b.createdAt - a.createdAt).slice(0, 6).map((m) => ({ text: doing(m), at: m.createdAt }));
    // a new clock hour: the memory of the hour that just ended with the most reactions (at least one) gets its own slide
    const hk = hourKey();
    if (hk !== lastHour) {
      const best = list.filter((m) => m.source !== "couple" && hourKey(m.createdAt) === hk - 1 && totalReactions(m.reactions) > 0)
        .sort((a, b) => totalReactions(b.reactions) - totalReactions(a.reactions))[0];
      if (best) highlights.push({ m: best, hour: hk - 1 });
      lastHour = hk;
    }
    if (started && !stage.firstChild) next();
    else if (started && tableOn() && queue.length && !arriving) next(); // a new memory arrives at once, not at the next beat
  };
  // ---- start, fullscreen, wake lock, music ----
  const music = parseYouTube(wall.musicUrl);
  const player = h("div", { class: "wall-music", hidden: true }, h("iframe", { title: t("Muzik"), allow: "autoplay; encrypted-media", referrerpolicy: "strict-origin-when-cross-origin" }));
  const keepAwake = async () => {
    try { const lock=await navigator.wakeLock?.request("screen");if(disposed)lock?.release?.().catch(()=>{});else wakeLock=lock; } catch { /* not allowed (low battery, no support): the screen may sleep */ }
  };
  const onVisible = () => { if (document.visibilityState === "visible" && started) keepAwake(); };
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.());
  const wake = () => {
    root.classList.remove("idle");
    clearTimeout(idleTimer); idleTimer = setTimeout(() => root.classList.add("idle"), IDLE_MS);
  };
  const begin = () => {
    if (started) return;
    started = true;
    saveSetup(browserSetupStorage(), slug, { tvStartedFor: tvFingerprint(event, { wall }), tvReviewedFor: null });
    overlay.remove();
    play("chime"); // the wall starting (only if sound is on)
    root.focus({ preventScroll: true }); // so the F key works
    root.requestFullscreen?.().catch(() => {});
    keepAwake();
    if (music) { player.firstChild.src = musicEmbed(music); player.hidden = false; musicBtn.hidden = false; }
    wake();
    next();
  };
  const musicBtn = h("button", { class: "iconbtn dark", "aria-label": t("Muzik"), hidden: true, onclick: () => player.classList.toggle("away") }, "♪");
  // The demo wall has no cover of its own, so its start screen shows the website's real photo (sizes in site-photos.json); a couple's own
  // event never borrows it: theirs shows their cover or nothing.
  const demoPhoto = slug === "demo" && event.demoPhotosAvailable !== false && !event.coverUrl ? sitePhoto("tv") : null;
  // the start screen: a tap anywhere (or the big button, or Enter) begins; the sound switch beside it does not
  const overlay = h("div", { class: "wall-start" + (demoPhoto ? " has-photo" : ""), role: "group", "aria-label": t("Mula paparan"), onclick: (e) => { if (!e.target.closest(".sound-switch, .setup-return")) begin(); } },
    demoPhoto && h("figure", { class: "ws-photo" },
      h("img", { src: demoPhoto.src, srcset: demoPhoto.srcset, sizes: "50vw", width: demoPhoto.width, height: demoPhoto.height, alt: demoPhoto.alt }),
      h("figcaption", {}, "Aiman & Alyana")),
    h("span", { class: "ws-text" },
      h("span", { class: "ws-names" }, `${displayNames(event.couple.first, event.couple.second)}`),
      h("span", { class: "ws-date" }, [event.dateLabel, event.hashtag].filter(Boolean).join(" · ")),
      h("button", { class: "ws-go", type: "button" }, icon("play"), t("Mula paparan")),
      h("span", { class: "ws-hint" }, music ? t("Skrin penuh, kekal hidup dan muzik bermula") : t("Skrin penuh dan kekal hidup")),
      h("span",{class:"ws-hint"},t("Kapsyen panjang memanjangkan masa paparan supaya semua halaman boleh dibaca. Tetapan saat asal kekal.")),
      soundSwitch({ dark: true }),
      (new URLSearchParams(location.search).has("setup") || new URLSearchParams(location.search).has("preview")) ? h("button", { type: "button", class: "hh-link setup-return", onclick: (e) => { e.stopPropagation(); go(managementReturnPath(slug, { returnTo: new URLSearchParams(location.search).get("returnTo"), returnTab: new URLSearchParams(location.search).get("returnTab"), setup: new URLSearchParams(location.search).has("setup") })); } }, t(new URLSearchParams(location.search).has("setup") ? "Kembali ke persediaan" : "Kembali ke pengurusan majlis")) : null));
  if (event.coverUrl) overlay.style.setProperty("--cover", `url(${JSON.stringify(event.coverUrl)})`);
  const autoTimer=new URLSearchParams(location.search).has("auto")?setTimeout(begin,300):null; // for a screen with no keyboard or mouse: tap-free start

  refresh();
  poll = setInterval(refresh, POLL_MS);
  tick = setInterval(drawTicker, 4000);
  const firstTicker=setTimeout(drawTicker, 1500);
  document.addEventListener("visibilitychange", onVisible);
  mount(() => { disposed=true;clearTimeout(autoTimer);clearTimeout(firstTicker);releaseCard();table?.dispose();tiles.forEach(c=>c.card?.dispose());arriving?.skip(); removeEventListener("resize", onResize); clearInterval(poll); clearInterval(tick); clearTimeout(timer); clearTimeout(idleTimer); document.removeEventListener("visibilitychange", onVisible); wakeLock?.release?.().catch(() => {}); player.firstChild.src = "about:blank"; if (document.fullscreenElement) document.exitFullscreen?.(); });

  const root = h("main", { class: `page slideshow wk-venue${wall.showQr ? "" : " no-qr"}`, tabindex: "-1" },
    h("div", { class: "sprogress" }, progress),
    h("header", { class: "slide-top" },
      h("button", { class: "iconbtn dark", "aria-label": t("Kembali"), onclick: () => go(managementReturnPath(slug, { returnTo: new URLSearchParams(location.search).get("returnTo"), returnTab: new URLSearchParams(location.search).get("returnTab"), setup: new URLSearchParams(location.search).has("setup") })) }, icon("back")),
      h("span", { class: "slide-top-r" }, wall.layout === "meja" ? countEl : null, musicBtn, h("button", { class: "iconbtn dark", "aria-label": t("Skrin penuh"), onclick: fullscreen }, "⛶"))),
    stage,
    player,
    h("footer", { class: "slide-foot" },
      h("div", { class: "fnames" }, h("strong", {}, `${displayNames(event.couple.first, event.couple.second)}`), h("span", {}, [event.dateLabel, event.hashtag].filter(Boolean).join(" · "))),
      wall.showTicker ? ticker : h("span", { class: "ticker" }),
      wall.showQr ? h("div", { class: "qrbox" }, h("span", {}, t("Imbas untuk"), h("br"), t("tambah kenangan")), h("div", { class: "qrframe" }, qr)) : null),
    overlay
  );
  root.addEventListener("mousemove", wake);
  root.addEventListener("keydown", (e) => { wake(); if (e.key === "f" || e.key === "F") fullscreen(); if ((e.key === "Enter" || e.key === " ") && !started) begin(); });
  return root;
}
