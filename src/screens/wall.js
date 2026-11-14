import {canExportStill,stillCardExport} from '../lib/still-card-export.js';
import {saveBlob} from '../lib/export.js';
import { guestHeader } from '../lib/guest-shell.js';
import { guestVisit,publicMemories,guestDestination,saveGuestPage,readGuestPage } from '../lib/guest-navigation.js';
import { memoryCard } from "../lib/memory-card.js";
import { demoNotice } from "../lib/demo-notice.js";
import { recoveryLink } from "../lib/upload-recovery.js";
import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { feature } from "../lib/events.js";
import { shareOrSave, fetchBlob } from "../lib/share.js";
import { clipExt } from "../lib/media.js";
import { REACTIONS, LEGACY_REACTIONS, totalReactions } from "../lib/reactions.js";
import { commentError, reactionError } from "../lib/guest-errors.js";
import { toneOf, messageCard, storyCard } from "../lib/frames.js";
import { t } from "../lib/i18n.js";
import { challengeBoard } from "../lib/challenges.js";
import { storyVideo, canStoryVideo } from "../lib/story-video.js";
import { openSheet } from "../lib/sheet.js";
import { ago } from "../lib/time.js";
import { confirmDialog } from "../lib/confirm.js";
import { commentsReadable, moderationActions } from "../lib/review.js";
import { quizFor } from "../lib/quiz.js";
import { readMine, mergeMine } from "../lib/mine.js";
import { openPlayer } from "../lib/wall-player.js";
import { openMemoryViewer } from "../lib/memory-viewer.js";
import { quizCard } from "../lib/quiz-card.js";
import { demoContextKey } from "../lib/demo-context.js";

const isPhoto = (m) => m.type === "photo" || m.type === "strip";
const isClip = (m) => m.type === "video" || m.type === "boomerang";
const initials = (name) => (name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "?";
const topEmoji = (counts = {}) => [...REACTIONS, ...LEGACY_REACTIONS].filter((e) => counts[e]).sort((a, b) => counts[b] - counts[a])[0];
// what a screen reader hears for each reaction (the emoji themselves are not read reliably)
const REACTION_NAMES = { "\u2764\ufe0f": "Sayang", "\ud83d\ude02": "Gelak", "\ud83e\udd32": "Doa", "\ud83d\ude0d": "Suka", "\ud83d\udd25": "Hebat", "\ud83e\udd79": "Terharu", "\ud83d\udc4f": "Tepuk" };
const reactionName = (e) => t(REACTION_NAMES[e] || "Reaksi");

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


const MOD = { approve: ["Luluskan", "Diluluskan", "approved"], reject: ["Tolak", "Ditolak", "rejected"], hide: ["Sembunyikan", "Disembunyikan", "rejected"] };

export function openMemorySheet(m, { slug, event, moderate = false, onChange = () => {}, onAction = () => {}, inline = false }) {
  const store = getStore();
  let active=true;
  const draft=guestVisit(slug).comments.get(m.id)||{name:"",text:"",clientId:crypto.randomUUID()};guestVisit(slug).comments.set(m.id,draft);
  const card = moderate ? memoryCard(m, { event }) : null;
  let counts = { ...(m.reactions || {}) };
  let mine = store.myReaction?.(slug, m.id) || null;
  const title = h("span", { class: "serif" }, m.type === "message" ? t("Ucapan {name}", { name: m.name || t("Tetamu") }) : t("Kenangan {name}", { name: m.name || t("Tetamu") }));
  const total = h("span", { class: "muted" });
  const grid = h("div", { class: "egrid" });
  const list = h("div", { class: "clist" });
  list.addEventListener("scroll",()=>{draft.commentY=list.scrollTop;},{passive:true});
  const drawReactions = () => {
    total.textContent = t("{n} reaksi", { n: totalReactions(counts) });
    const shown = [...REACTIONS, ...LEGACY_REACTIONS.filter((e) => counts[e])];
    grid.replaceChildren(...shown.map((e) => h("button", { class: `ebtn${mine === e ? " on" : ""}`, "aria-pressed": String(mine === e), "aria-label": e, disabled: moderate || feature(event,"reactions")===false, onclick: async () => {
      try {
        const r = await store.react(slug, m.id, e);
        if(!active)return;counts = r.reactions; mine = r.mine; m.reactions=counts;drawReactions(); onChange({ counts, mine });
      } catch (err) { console.error(err); toast(t(reactionError(err).text)); }
    } }, h("span", {}, e), h("small", {}, String(counts[e] || 0)))));
  };
  const live = !m.private && (!moderate || commentsReadable(m.status));
  const load = async () => {
    if (!live) { list.replaceChildren(h("p", { class: "muted none" }, t(m.private ? "Kiriman peribadi tidak mempunyai komen atau reaksi awam." : "Komen dan reaksi boleh dilihat selepas kenangan ini diluluskan."))); return; }
    try {
      const items = await store.listComments(slug, m.id);
      if(!active)return;
      list.replaceChildren(...(items.length ? items.map((c) => h("div", { class: "citem" },
        h("span", { class: "av" }, initials(c.name)),
        h("div", {}, h("p", { class: "cn" }, h("b", {}, c.name || t("Tetamu")), h("span", {}, ` · ${ago(c.createdAt)}`)), h("p", { class: "ct" }, c.text)),
        moderate ? h("button", { class: "x", "aria-label": t("Padam komen"), onclick: async () => { await store.removeComment(slug, m.id, c.id); load(); } }, icon("close")) : null)) : [h("p", { class: "muted none" }, t("Belum ada komen."))]));
      list.scrollTop=draft.commentY||0;onChange({ counts, mine, comments: items.length });
    } catch (err) { console.error(err); list.replaceChildren(h("p", { class: "muted none" }, t("Komen tidak dapat dimuatkan."))); }
  };
  const remembered = (() => { try { return localStorage.getItem("kenang-name") || ""; } catch { return ""; } })();
  const name = h("input", { type: "text", maxlength: 40, placeholder: t("Nama anda"), value: draft.name || remembered, "aria-label": t("Nama anda") });
  const text = h("input", { type: "text", maxlength: 200, value:draft.text, placeholder: t("Tulis komen…"), "aria-label": t("Tulis komen…") });
  draft.listeners ||= new Set();
  const notify=()=>draft.listeners.forEach(fn=>fn());
  const keepComment=()=>{
    if(draft.sending)return;
    if(draft.attempted&&(draft.name!==name.value||draft.text!==text.value)){draft.clientId=crypto.randomUUID();draft.attempted=false;}
    draft.name=name.value;draft.text=text.value;
  };
  name.addEventListener("input",keepComment);text.addEventListener("input",keepComment);
  const send=h("button",{class:"sendbtn","aria-label":t("Hantar"),onclick:async()=>{
    if(draft.sending)return;
    if(!text.value.trim()||!name.value.trim()){toast(t("Isi nama dan komen."));return;}
    keepComment();const snapshot={name:draft.name.trim(),text:draft.text.trim(),clientId:draft.clientId};
    draft.sending=true;draft.attempted=true;notify();
    try{
      await store.addComment(slug,m.id,snapshot);draft.clientId=crypto.randomUUID();draft.attempted=false;draft.text="";draft.name=snapshot.name;
      try{localStorage.setItem("kenang-name",snapshot.name);}catch{}
    }catch(err){if(active)toast(t(commentError(err).text));}
    finally{draft.sending=false;notify();}
  }},icon("send"));
  const syncComment=()=>{if(!active)return;name.value=draft.name||remembered;text.value=draft.text;send.disabled=name.disabled=text.disabled=Boolean(draft.sending);if(!draft.sending)load();};
  draft.listeners.add(syncComment);send.disabled=name.disabled=text.disabled=Boolean(draft.sending);
  text.addEventListener("keydown", (e) => e.key === "Enter" && send.click());
  const raw = m.mediaUrl && (isPhoto(m) || isClip(m)) && feature(event, "share") ? h("button", { class: "btn light slim", onclick: async () => { const blob = await fetchBlob(m.mediaUrl); shareOrSave(blob, `kenangan-${m.id.slice(0, 6)}.${blob.type.startsWith("video/") ? clipExt(blob) : "jpg"}`, event.hashtag || ""); } }, icon("download"), t("Simpan fail asal")) : null;
  const story = !moderate && canStory(m, event) ? h("button", { class: "btn light slim", onclick: async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    try { await shareStory(m, event); } catch (err) { console.error(err); toast(t("Kad Story tidak dapat disediakan.")); }
    btn.disabled = false;
  } }, icon("share"), t("Kongsi ke Story")) : null;
  // what the couple can do with it, by where it stands: approve, hide or delete without leaving the sheet
  const act = (key) => h("button", { class: `btn slim ${key === "approve" ? "primary" : "light"}`, onclick: async (e) => {
    const [, doneKey, status] = MOD[key]; const done = t(doneKey);
    e.currentTarget.disabled = true;
    try { await store.setStatus(slug, m.id, status); toast(done); sheet.close(); onAction({ id: m.id, from: m.status, to: status, label: `${done} · ${m.name || t("Tetamu")}` }); } catch (err) { console.error(err); toast(t("Tidak dapat menukar. Cuba lagi.")); e.currentTarget.disabled = false; }
  } }, t(MOD[key][0]));
  const del = () => h("button", { class: "btn slim light danger", onclick: async () => {
    if (!(await confirmDialog({ title: t("Padam kenangan daripada {name}?", { name: m.name || t("Tetamu") }), text: t("Ia akan dipadam untuk selama-lamanya, bersama komen dan reaksinya."), confirmLabel: t("Padam"), danger: true }))) return;
    try { await store.removeMemory(slug, m.id); toast(t("Dipadam")); sheet.close(); onAction(); } catch (err) { console.error(err); toast(t("Tidak dapat memadam. Cuba lagi.")); }
  } }, t("Padam"));
  const actions = moderate ? h("div", { class: "btnrow sheet-actions" }, moderationActions(m.status).map((key) => (key === "delete" ? del() : act(key)))) : null;
  const content=h("div", { class: "sheet-body wk-discussion" },
    card?.el || null,
    h("div", { class: "sheet-title" }, title, live ? total : null),
    actions,
    live ? grid : null, live ? h("div", { class: "sep" }) : null, list,
    moderate ? null : h("div", { class: "cform" }, h("div", { class: "cfields" }, name, text), send),
    raw,story,
    canExportStill(m,event)?h('button',{type:'button',class:'btn light slim',onclick:async e=>{const button=e.currentTarget;button.disabled=true;try{const{blob}=await stillCardExport(m,event);saveBlob(blob,`kad-kapsyen-${m.id}.png`);}catch{toast(t('Kad kapsyen tidak dapat disediakan. Cuba lagi.'));}finally{button.disabled=false;}}},t('Kad gambar dengan kapsyen penuh (PNG)')):null);
  const dispose=()=>{keepComment();active=false;draft.listeners.delete(syncComment);card?.dispose();};
  const sheet = inline ? {panel:content,close:dispose} : openSheet(content,{onClose:dispose});
  drawReactions();
  if (moderate) {
    sheet.panel.classList.add("wk-ui", "wk-moderation"); sheet.panel.setAttribute("aria-label", title.textContent);
    const close = h("button", { type: "button", class: "wk-btn wk-moderation-close", onclick: sheet.close }, t("Tutup"));
    sheet.panel.prepend(close); close.focus();
    sheet.panel.addEventListener("keydown", e => {
      if (e.key !== "Tab" || document.querySelector(".confirm-scrim")) return;
      const controls = [...sheet.panel.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),textarea:not(:disabled),audio[controls],video[controls]')].filter(el => el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    });
  }
  load();
  return inline ? {el:content,dispose} : sheet;
}


export function openGuestMemory({list,start=0,event,slug,onChange,onClose,onLanguage}) {
 const visit=guestVisit(slug);visit.viewerReading||={};
 return openMemoryViewer({list,start,event,guest:true,onLanguage,readingState:visit.viewerReading,describe:subOf,
  renderCard:m=>memoryCard(m,{event}),
  renderActions:m=>m.waiting?null:openMemorySheet(m,{slug,event,inline:true}),
  onChange,onClose});
}


/* ---------- one memory on the wall: a print on a table ---------- */
const CHUNK = 27; // how many prints are put on the table at a time; more are added as the guest scrolls down

const ownReceipt = (m) => m.private ? t("Resit: untuk pengantin sahaja") : m.status === "pending" ? t("Resit: menunggu kelulusan") : t("Salinan kiriman anda pada peranti ini");
const subOf = (m) => (m.sample ? t("Contoh kenangan") : m.waiting ? ownReceipt(m) : m.mine ? t("Baru · anda") : m.source === "couple" && m.message ? m.message : ago(m.createdAt));

/* ---------- the wall ---------- */
export function wall({ event, slug, go, rerender, mount }) {
  const store = getStore();
  const names = `${event.couple.first} & ${event.couple.second}`;
  const uploadsOpen = event.uploadsOpen !== false;
  const hasChallenges = Boolean(feature(event, "prompts") && event.prompts?.length);
  const quizCount = quizFor(event, store.getSettings?.(slug)).length;
  const demo = slug === "demo"; // the accepted redesign (title row, rope, masonry) only exists on the demo; real events keep the old wall
  const scrollKey = `kenang-wallview-${demoContextKey(slug,event.demoVariant)}`;
  let items = [];
  let loaded = false, failed = false, refreshFailed = false;
  let filter = "all";
  let shown = CHUNK;
  let held = [];       // memories that arrived while the guest was reading further down: told about, never pushed in under their finger
  let view = [];       // what the table currently lists, for adding more prints as the guest scrolls
  let rendered = 0;

  // keep the guest's place when they go to take a photo, play the quiz and come back
  const leave = (path) => {
    try { sessionStorage.setItem(scrollKey, JSON.stringify({ y: window.scrollY, shown, filter })); } catch { /* private mode */ }
    go(path.includes("/quiz")||path.includes("/create")?guestDestination(slug,path.includes("/quiz")?"quiz":"create",`${location.pathname}${location.search}`)+(path.includes("?")?"?"+path.split("?")[1]:""):path);
  };

  const countLine = h("span", { class: "sub" }, names);
  const guestLine = h("span", { class: "pw-guests", role: "status" });
  const hint = h("span", { class: "pw-hint" }, t("Ketik untuk lihat. Leret atau guna anak panah dalam pemapar."));
  let slideshow=null;
  const playAll = (start = 0) => {
    const list = items.filter((m) => !m.waiting && (m.mediaUrl || m.type === "message")).reverse(); // oldest first
    if (!list.length) { toast(t("Belum ada kenangan untuk dimainkan.")); return; }
    remember();slideshow=openPlayer({ list, event, start, tone: toneOf,onClose:()=>{slideshow=null;}, onAdd: uploadsOpen ? () => leave(`/${slug}/create`) : null });
  };
  const tools = h("div", { class: "pw-tools" }, h("button", { type: "button", class: "pw-play", onclick: () => playAll(0) }, h("span", { class: "pw-play-i" }, icon("play")), h("span", {}, t("Tayangan slaid"))), hint);
  const tabs = h("div", { class: "pw-tabs", role: "tablist", "aria-label": t("Tapis") });
  tabs.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();
    const buttons=[...tabs.querySelectorAll('button')],at=buttons.indexOf(document.activeElement);
    const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(at+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
    buttons[next]?.click();tabs.querySelector('.on')?.focus({preventScroll:true});
  });
  if (demo) tabs.classList.add("v3-tabs");
  const tabWrap = h("div", { class: "pw-tabwrap" }, tabs, demo ? h("span", { class: "pw-hint2" }, t("Klik untuk lihat penuh · ← → untuk seterusnya")) : null);
  const rope = h("section", { class: "pw-rope", hidden: true, "aria-label": t("Pilihan pengantin") });
  const banner = h("div", { class: "pw-banner" });
  const grid = h("div", { class: "pw-grid" });
  // demo: masonry. Tiles go to the columns in turn (row by row), so adding more while scrolling never moves what is already there.
  const colCount = () => (innerWidth >= 1100 ? 4 : innerWidth >= 720 ? 3 : 2);
  let colsEl = null, colN = 0;
  const makeCols = () => { colN = colCount(); colsEl = h("div", { class: "pw-cols" }, Array.from({ length: colN }, () => h("div", { class: "pw-col-stack" }))); grid.append(colsEl); };
  const place = (button, i) => { if (!demo) { grid.append(button); return; } if (!colsEl) makeCols(); colsEl.children[i % colN].append(button); };
  const relayout = () => { if (!demo || !colsEl || colCount() === colN) return; const list = tiles; colsEl.remove(); colsEl = null; list.forEach((b, i) => place(b, i)); };
  const clock = (ms) => { try { return new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); } catch { return ""; } };
  const WAVE = [10, 18, 26, 14, 22, 30, 16, 24, 12, 20, 28, 14, 18, 10, 22, 16, 12, 8];
  // demo tile: the card's own picture/quote, then the design's footer (tag chip, bold name, time)
  const tileBody = (m, card) => {
    const voice = m.type === "voice" && !m.waiting && m.mediaUrl, clip = isClip(m) && !m.waiting && m.mediaUrl;
    const media = h("div", { class: "pw-media", "data-kind": m.type === "message" ? "wish" : voice ? "voice" : clip ? "clip" : "photo" }, card.el);
    if (voice) media.append(h("span", { class: "pw-voice", "aria-hidden": "true" }, h("span", { class: "pw-voice-btn" }, icon("play")), h("span", { class: "pw-wave" }, WAVE.map((n) => h("i", { style: `height:${n}px` })))));
    if (clip) {
      const label = h("span", {}, t(m.type === "boomerang" ? "Boomerang" : "Video"));
      media.append(h("span", { class: "pw-pill", "aria-hidden": "true" }, icon("play"), label));
      card.media?.addEventListener("loadedmetadata", () => { const d = card.media.duration; if (m.type === "video" && Number.isFinite(d)) label.textContent = `${t("Video")} · ${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, "0")}`; }, { once: true });
    }
    let kind = card.el.querySelector(".wk-memory-kind")?.textContent || "";
    if (m.prompt) kind = m.sample ? `${t("Contoh")} · ${t("Cabaran")}` : t("Cabaran");
    return [media, h("div", { class: "pw-meta" }, kind ? h("span", { class: "v3-tag" }, kind) : null, h("div", { class: "pw-who" }, h("b", {}, m.name || t("Tetamu")), h("span", {}, clock(m.createdAt))))];
  };
  const more = h("div", { class: "pw-more", hidden: true }, t("Memuatkan lagi…"));
  const live = h("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const chip = h("button", { type: "button", class: "pw-chip", hidden: true }, icon("back"), h("span", {}));
  const matches = (key, m) => key === "all" || (key === "lane" ? m.source === "couple" : key === "photo" ? isPhoto(m) : key === "video" ? isClip(m) : key === "challenge" ? Boolean(m.prompt) : m.type === key);

  const note = (kind, iconName, title, body, action) => h("div", { class: `hh-banner ${kind}`, role: "status" }, icon(iconName), h("span", { class: "msg" }, h("strong", {}, title), body ? h("span", {}, body) : null), action || null);
  const drawBanner = () => {
    banner.replaceChildren(
      ...(!uploadsOpen ? [note("info", "lock", t("Muat naik ditutup"), t("Pengantin telah menutup muat naik. Anda masih boleh melihat dinding dan memberi reaksi."))] : []),
      ...(failed && !loaded ? [note("err", "alert", t("Tidak dapat memuatkan kenangan"), t("Semak sambungan anda."), h("button", { type: "button", class: "hh-link", onclick: () => { failed = false; drawBanner(); load(); } }, t("Cuba lagi")))] : []),
      ...(refreshFailed && loaded ? [note("info", "alert", t("Tidak dapat menyemak kenangan baharu"), t("Dinding yang ada masih dipaparkan."), h("button", { type: "button", class: "hh-link", onclick: () => refresh() }, t("Cuba lagi")))] : []));
  };


  let tiles=[],activeViewer=null,activeId=null,lastOpened=null,disposed=false;
  const fill=to=>{
    for(;rendered<Math.min(to,view.length);rendered++){
      const m=view[rendered],card=memoryCard(m,{event,size:'thumb'});card.el.inert=true;
      const button=h('button',{type:'button',class:`wk-memory-tile${demo?' v3-card pw-tile':''}`,'data-memory-id':m.id,'aria-label':`${t('Lihat kenangan')} · ${m.name||t('Tetamu')}`,onclick:()=>lift(view.findIndex(x=>x.id===m.id))},...(demo?tileBody(m,card):[card.el]), m.waiting?h('span',{class:demo?'pw-receipt':''},ownReceipt(m)):null);
      button.dispose=()=>card.dispose();tiles[rendered]=button;place(button,rendered);
    }
    more.hidden=rendered>=view.length;
  };
  const remember=()=>{const saved={y:window.scrollY,shown,filter,opened:activeId,lastOpened};saveGuestPage(slug,"wall",saved,event.demoVariant);try{sessionStorage.setItem(scrollKey,JSON.stringify(saved));}catch{}};
  const language=()=>{remember();rerender();};
  const openAt=id=>{const at=view.findIndex(m=>m.id===id);if(at<0)return;if(at>=rendered)fill(at+1);tiles[at]?.focus({preventScroll:true});lift(at);};
  function lift(start){
    if(activeViewer||start<0)return;
    const savedY=window.scrollY;
    activeViewer=openGuestMemory({list:view,start,event,slug,onLanguage:language,
      onChange:(m,index)=>{activeId=m.id;lastOpened=m.id;shown=Math.max(shown,index+1);if(index>=rendered)fill(index+1);remember();},
      onClose:()=>{activeViewer=null;if(!disposed){const tile=tiles.find(t=>t.dataset.memoryId===activeId);activeId=null;window.scrollTo(0,savedY);tile?.focus({preventScroll:true});remember();}}});
  }
  const promptCard = (p, idx) => {
    const mem = items.filter((m) => m.prompt === p);
    const photos = mem.filter(isPhoto).slice(0, 3);
    return h("div", { class: "cb-card" },
      h("span", { class: "n" }, String(idx + 1)),
      h("div", { class: "txt" }, h("strong", {}, p), h("span", {}, mem.length ? t("{n} kenangan", { n: mem.length }) : t("Belum ada"))),
      photos.length ? h("div", { class: "thumbs", "aria-hidden": "true" }, photos.map((m, k) => h("img", { src: m.mediaUrl, alt: "", style: `--r:${[-2, 1.5, -1][k]}deg` }))) : null,
      uploadsOpen ? h("button", { type: "button", class: "hh-link", onclick: () => leave(`/${slug}/create?prompt=${idx}`) }, t("Sertai cabaran")) : null);
  };
  const challengeIntro = () => {
    const board = challengeBoard(items, event.prompts || []);
    const n = (event.prompts || []).length;
    return [
      quizCount ? h("button", { type: "button", class: "cb-quiz", onclick: () => leave(`/${slug}/quiz`) }, h("span", {}, h("strong", {}, t("Teka Pengantin")), h("small", {}, t("{n} soalan", { n: quizCount }))), h("span", { "aria-hidden": "true" }, "›")) : null,
      h("h2", { class: "cb-h" }, t("Cabaran daripada pengantin")),
      h("p", { class: "cb-lead" }, t("Siapkan semua {n} cabaran untuk dapat lencana meterai.", { n })),
      ...event.prompts.map(promptCard),
      board.length ? h("div", { class: "cb-board" }, h("h3", {}, t("Papan Cabaran")), board.slice(0, 8).map((r, i) => h("div", { class: `brow${r.champion ? " gold" : ""}` }, h("span", { class: "rk" }, String(i + 1)), h("strong", {}, r.name), h("div", { class: "dots sm" }, Array.from({ length: n }, (_, k) => h("span", { class: k < r.done ? "dot on" : "dot" })))))) : null];
  };

  const draw = () => {
    const mine = readMine(localStorage, slug, Date.now(), event.demoVariant);
    const merged = mergeMine(items, mine);
    const live_ = merged.items;
    const waiting = merged.waiting.map((e) => ({ ...e, waiting: true }));
    countLine.textContent = `${names} · ${t("{n} kenangan", { n: live_.length })}`;
    guestLine.textContent = t("{n} kenangan daripada {g} tetamu", { n: live_.length, g: new Set(live_.map((m) => m.name || m.id)).size });
    const list = [["all", t("Semua")], ["photo", t("Foto & jalur")], ["message", t("Ucapan")], ...(hasChallenges ? [["challenge", t("Cabaran")]] : []), ["video", t("Video & boomerang")], ["voice", t("Suara")], ["lane", t("Imbas kembali")]]
      .filter(([k]) => k !== "lane" || live_.some((m) => m.source === "couple"));
    if (!list.some(([k]) => k === filter)) filter = "all";
    tabs.replaceChildren(...list.map(([key, label]) => h("button", { type: "button", role: "tab", tabindex:key===filter?"0":"-1", "aria-selected": String(key === filter), class: `${key === filter ? "on" : ""}${demo ? " v3-tab" : ""}`.trim(), onclick: () => { filter = key; shown = CHUNK; draw(); window.scrollTo(0, 0);remember(); } }, label, demo ? h("span", { class: "v3-cnt" }, String([...waiting, ...live_].filter((m) => matches(key, m)).length)) : null)));
    requestAnimationFrame(() => { const on = tabs.querySelector(".on"); if (on) tabs.scrollLeft = on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2; });
    tiles.forEach(t=>t.dispose?.());grid.replaceChildren(); rendered = 0; tiles = []; colsEl = null;
    if (!loaded) {
      grid.replaceChildren(h("p",{role:"status"},t("Memuatkan…")));
      view = []; more.hidden = true; return;
    }
    if (filter === "challenge") {
      view = live_.filter((m) => m.prompt);
      grid.append(h("div", { class: "pw-span" }, challengeIntro()));
    } else {
      view = [...waiting.filter((m) => matches(filter, m)), ...live_.filter((m) => matches(filter, m))];
      if (filter === "lane") grid.append(h("div", { class: "pw-span" }, h("h2", { class: "cb-h" }, t("Imbas kembali")), h("p", { class: "cb-lead" }, t("Gambar lama pilihan {names}, dari sebelum hari ini.", { names }))));
    }
    if (!view.length && filter !== "challenge") {
      const kinds = [["photo", "Foto"], ["wish", "Ucapan"], ["voice", "Suara"], ["video", "Video"]];
      const here = { all: "photo", photo: "photo", message: "wish", voice: "voice", video: "video", lane: "photo" }[filter] || "photo";
      grid.append(h("div", { class: "pw-span pw-empty" },
        h("div", { class: "pe-line", "aria-hidden": "true" }, h("i", { class: "pe-rope" }), ...kinds.map(([k], i) => h("span", { class: `pe-slot${k === here || filter === "all" ? " hot" : ""}`, style: `--i:${i}` }, icon(k === "wish" ? "pen" : k === "voice" ? "mic" : k === "video" ? "video" : "camera")))),
        h("strong", {}, filter === "all" ? t("Jadilah yang pertama") : t("Belum ada kenangan di sini.")),
        h("span", {}, filter === "all" ? t("Gambar, ucapan, nota suara dan video akan tergantung di sini.") : t("Cuba tab lain, atau jadilah yang pertama menghantarnya.")),
        null)); // the "Tambah kenangan" bar at the foot of the wall is the button
    }
    fill(shown);
    drawRope(live_);
  };
  // "Pilihan pengantin" (demo only): prints hanging on a rope (the couple's own picks, else the newest photos). Tapping one opens it in the viewer.
  const SVGNS = "http://www.w3.org/2000/svg";
  const ropeLine = (cls, box, d, width) => { const svg = document.createElementNS(SVGNS, "svg"), path = document.createElementNS(SVGNS, "path"); svg.setAttribute("class", cls); svg.setAttribute("viewBox", box); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true"); path.setAttribute("d", d); path.setAttribute("fill", "none"); path.setAttribute("stroke", "#B98A3E"); path.setAttribute("stroke-width", width); svg.append(path); return svg; };
  // x in px of the 1120 design column, y in px, tilt in degrees (the artboard's six prints); the phone shows the first three (see CSS)
  const SLOTS = [[40, 72, -5], [215, 100, 3], [395, 108, -2], [580, 96, 4], [765, 78, -4], [945, 70, 5]];
  function drawRope(list) {
    if (!demo) return;
    const couple = list.filter((m) => m.source === "couple" && isPhoto(m) && m.mediaUrl);
    const picks = (couple.length >= 3 ? couple : list.filter((m) => isPhoto(m) && m.mediaUrl)).slice(0, 6);
    rope.hidden = filter !== "all" || picks.length < 3;
    if (rope.hidden) { rope.replaceChildren(); return; }
    const at = (k) => (picks.length >= 6 ? k : Math.round((k * 5) / (picks.length - 1)));
    rope.replaceChildren(
      h("span", { class: "v3-eyebrow pw-rope-title" }, couple.length >= 3 ? t("Pilihan pengantin") : t("Kenangan terkini")),
      ropeLine("pw-rope-line pw-rope-d", "0 0 1120 110", "M-4 16 Q280 86 560 40 T1124 18", "2.2"),
      ropeLine("pw-rope-line pw-rope-m", "0 0 390 80", "M-4 14 Q195 70 394 14", "2"),
      ...picks.map((m, k) => { const [x, y, r] = SLOTS[at(k)]; return h("button", { type: "button", class: "pw-print v3-print", style: `--x:${(x / 1120) * 100}%;--y:${y}px;--r:${r}deg`, "aria-label": `${t("Lihat kenangan")} · ${m.name || t("Tetamu")}`,
        onclick: () => { const i = view.findIndex((v) => v.id === m.id); if (i >= 0) lift(i); } },
        h("i", { class: "pw-tape", "aria-hidden": "true" }), h("img", { src: m.mediaUrl, alt: "" }), h("span", {}, m.name || t("Tetamu"))); }));
  }

  /* ---------- loading, and checking for new memories every few seconds ---------- */
  const near = () => window.scrollY < 120;
  let lastTold = 0;
  const showChip = () => {
    chip.hidden = !held.length;
    chip.lastChild.textContent = t("{n} kenangan baru", { n: held.length });
    const now = Date.now(); // announced politely, at most once every 10 seconds
    if (held.length && now - lastTold > 10000) { live.textContent = t("{n} kenangan baru", { n: held.length }); lastTold = now; }
  };
  const take = (list) => { list.forEach((m) => { m.fresh = true; }); items = [...list, ...items]; };
  chip.addEventListener("click", () => { take(held); held = []; showChip(); shown = Math.max(shown, CHUNK); draw(); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });

  async function load() {
    try {
      items = publicMemories(await store.listMemories(slug, { status: "approved" }));if(disposed)return;
      loaded = true; failed = false; refreshFailed = false;
      let restore = readGuestPage(slug,"wall",event.demoVariant);
      try { restore ||= JSON.parse(sessionStorage.getItem(scrollKey) || "null"); } catch { /* private mode */ }
      if (restore) {lastOpened=restore.lastOpened||null; filter = restore.filter || "all"; shown = Math.max(CHUNK, restore.shown || CHUNK); }
      drawBanner(); draw();
      requestAnimationFrame(()=>{if(disposed)return;window.scrollTo(0,restore?.y||0);const recent=new URLSearchParams(location.search).get("memory");if(recent||restore?.opened)openAt(recent||restore.opened);});
    } catch (err) { console.error(err); failed = true; drawBanner(); }
  }
  async function refresh() {
    if (!loaded || document.hidden) return;
    try {
      if(activeViewer||slideshow)return;
      const fresh = publicMemories((store.recentMemories && await store.recentMemories(slug)) || await store.listMemories(slug, { status: "approved" }));if(disposed)return;
      refreshFailed = false;
      const known = new Set([...items, ...held].map((m) => m.id));
      const added = fresh.filter((m) => !known.has(m.id));
      // a memory the couple hid since: it is gone from the newest page although it is newer than the oldest one there
      const ids = new Set(fresh.map((m) => m.id));
      const oldest = fresh.length >= 30 ? fresh[fresh.length - 1].createdAt : -Infinity;
      const gone = items.filter((m) => m.createdAt >= oldest && !ids.has(m.id));
      if (gone.length) { items = items.filter((m) => !gone.includes(m)); held = held.filter((m) => !gone.includes(m)); }
      if (added.length) { if (near() && filter !== "challenge") take(added); else held = [...added, ...held]; }
      if (added.length || gone.length) draw();
      showChip(); drawBanner();
    } catch { refreshFailed = true; drawBanner(); }
  }
  load();
  const timer = setInterval(refresh, 7000);
  const visible = () => { if (!document.hidden) refresh(); };
  document.addEventListener("visibilitychange", visible);
  const watcher = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting) && rendered < view.length) { shown += CHUNK; fill(shown); } }, { rootMargin: "600px" }) : null;
  watcher?.observe(more);
  addEventListener("resize", relayout);
  mount?.(() => { removeEventListener("resize", relayout); remember();disposed=true;activeViewer?.close();slideshow?.close();tiles.forEach(t=>t.dispose?.()); clearInterval(timer); document.removeEventListener("visibilitychange", visible); watcher?.disconnect(); document.querySelector(".fan")?.remove(); });
  draw();

  const head = guestHeader({event,slug,go,onLanguage:language,title:'Galeri tetamu',back:()=>leave(`/${slug}`)});
  if (!demo) {
    return h("main", { class: "page wallpage pw wk-ui wk-guest-gallery", "data-event-theme":"" },
      head,
      h('p',{class:'wk-gallery-count',role:'status'},countLine),
      h('details',{class:'wk-own-note',hidden:!readMine(localStorage,slug).length},h('summary',{},t('Keterangan resit pada peranti ini')),h('p',{},t('Paparan resit pada peranti ini merangkumi sehingga 20 kiriman dalam 3 hari terakhir. Ia bukan salinan fail penuh atau senarai awam.'),' ',t('Status ini ialah resit sewaktu kiriman diterima. Pengantin boleh mengubah keterlihatan selepas itu.'))),
      demoNotice(slug, { details: true }),
      recoveryLink({ slug, go:path=>leave(path) }),
      tabWrap, tools, quizCount ? h("div", { class: "pw-quizrow" }, quizCard({ event, count: quizCount, go: () => leave(`/${slug}/quiz`), compact: true })) : null, banner, chip, live, grid, more,
      uploadsOpen ? h("div", { class: "walledge" }, h("button", { class: "btn primary", onclick: () => leave(`/${slug}/create`) }, icon("camera"), t("Tambah kenangan"))) : null);
  }

  /* ---- demo: the accepted Galeri tetamu design ---- */
  // header bar: back, names + date, tools. The crumb and the title move down into the 1120px column.
  const nav = head.querySelector("nav"), title = head.querySelector("h1");
  head.querySelector(".wk-guest-brand strong").textContent = [event.name, event.dateLabel].filter(Boolean).join(" · ");
  head.querySelector(".wk-guest-brand button")?.setAttribute("aria-label", t("Kembali"));
  nav.classList.add("v3-crumb");
  nav.firstElementChild?.after(h("span", { "aria-hidden": "true" }, "/"), h("span", { "aria-current": "page" }, t("Galeri tetamu")));
  title.classList.add("v3-t-h1"); guestLine.classList.add("v3-t-body");
  const toQuiz = () => leave(`/${slug}/quiz`), toAdd = () => leave(`/${slug}/create`);
  const titleRow = h("div", { class: "pw-titlerow" },
    h("div", { class: "pw-titles" }, title, guestLine),
    h("div", { class: "pw-actions" },
      h("button", { type: "button", class: "v3-btn v3-btn-secondary", onclick: () => playAll(0) }, icon("play"), t("Tayangan slaid")),
      uploadsOpen ? h("button", { type: "button", class: "v3-btn v3-btn-primary", onclick: toAdd }, icon("plus"), t("Tambah kenangan")) : null));
  const quizRow = quizCount ? h("button", { type: "button", class: "pw-quizcard v3-card", onclick: toQuiz },
    h("span", { class: "pw-quiz-ic", "aria-hidden": "true" }, icon("quiz")),
    h("span", { class: "pw-quiz-tx" }, h("span", { class: "v3-eyebrow" }, t("{n} soalan · {m} minit", { n: quizCount, m: Math.max(1, Math.round(quizCount / 3)) })), h("b", {}, t("Teka Pengantin — sejauh mana anda kenal mereka?"))),
    h("span", { class: "v3-btn v3-btn-gold v3-btn-sm pw-quiz-go" }, t("Main kuiz"), icon("arrow"))) : null;
  // phone: the two buttons under the tabs, and the add button floats
  const mobTools = h("div", { class: "pw-mobtools" },
    h("button", { type: "button", class: "v3-btn v3-btn-secondary v3-btn-sm", onclick: () => playAll(0) }, icon("play"), t("Tayangan slaid")),
    quizCount ? h("button", { type: "button", class: "v3-btn v3-btn-gold v3-btn-sm", onclick: toQuiz }, icon("quiz"), t("Teka Pengantin")) : null);
  const hintM = h("p", { class: "pw-hint3" }, t("Ketik kad untuk lihat penuh. Leret untuk seterusnya."));
  return h("main", { class: "page wallpage pw wk-ui wk-guest-gallery", "data-event-theme":"" },
    head,
    h("div", { class: "pw-body" },
      nav, titleRow,
      h('details',{class:'wk-own-note',hidden:!readMine(localStorage,slug).length},h('summary',{},t('Keterangan resit pada peranti ini')),h('p',{},t('Paparan resit pada peranti ini merangkumi sehingga 20 kiriman dalam 3 hari terakhir. Ia bukan salinan fail penuh atau senarai awam.'),' ',t('Status ini ialah resit sewaktu kiriman diterima. Pengantin boleh mengubah keterlihatan selepas itu.'))),
      demoNotice(slug, { details: true }),
      recoveryLink({ slug, go:path=>leave(path) }),
      rope, quizRow, tabWrap, mobTools, hintM, banner, chip, live, grid, more),
    uploadsOpen ? h("div", { class: "walledge" }, h("button", { class: "v3-fab", onclick: toAdd }, icon("plus"), t("Tambah kenangan"))) : null);
}
