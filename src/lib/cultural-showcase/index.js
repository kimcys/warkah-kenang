// Warkah — cultural wedding showcase (homepage section only).
// Vanilla ES module. No framework, no animation runtime: CSS animations + native browser APIs.
//
//   import { mountCulturalShowcase } from './cultural-showcase/index.js';
//   const showcase = mountCulturalShowcase(document.querySelector('#cultural-showcase'), {
//     lang: 'ms',                        // 'ms' | 'en' — pass the page's current language
//     photos: APPROVED_MALAY_PHOTOS,     // existing approved collection, in its existing order (6 items)
//   });
//   showcase.setLang('en');             // call from the app's existing language switch
//
// Adapted from the supplied handoff. Session presentation state is supplied by the
// app; the shared viewer is injected. No customer setting or transport is used.

import { SHOWCASE as D } from './states.js';
import { ART } from './assets.js';
import { reducedMotion } from '../motion.js';
import { normalizedShowcaseState } from './state.js';

const art = (path) => ART[path];

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (str, n, total) => String(str).replace('{n}', n).replace('{total}', total);
const pct = (a, b) => `${+(a / b * 100).toFixed(3)}%`;
const now = () => (window.performance && performance.now()) || Date.now();
const ARROW = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 11L11 5M6 5H11V10"/></svg>';
const QUICK_MS = 450;        // a selection within this window of the previous one uses quick mode

// Pointed-arch path (same geometry as the artwork) used to clip Malay photos.
function archPoint(w, h, k = 0.62) {
  const r = k * w, hg = Math.sqrt(r * r - (r - w / 2) ** 2);
  return `M0 ${h}V${hg}A${r} ${r} 0 0 1 ${w / 2} 0A${r} ${r} 0 0 1 ${w} ${hg}V${h}Z`;
}

export function mountCulturalShowcase(root, options = {}) {
  const opt = Object.assign({ lang: 'ms', photos: [], idPrefix: 'wcs' }, options);
  opt.photos = opt.photos.filter(photo => photo?.src).slice(0, 6);
  const initial = normalizedShowcaseState(opt.state, opt.photos.length);
  let disposed = false, layout = '', viewer = null, resizeObserver, preferenceObserver;
  const frames = new Set();
  const frame = callback => { const id = requestAnimationFrame(() => { frames.delete(id); if (!disposed) callback(); }); frames.add(id); return id; };
  const P = opt.idPrefix;
  const reducedQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const s = {
    lang: opt.lang === 'en' ? 'en' : 'ms',
    culture: initial.culture,
    evt: initial.events,
    hero: initial.photo,
    mode: 'entry', entered: initial.entered, skip: initial.entered,
  };
  let lastChange = 0, io = null;
  const T = () => D.copy[s.lang];
  const photoCount = () => opt.photos.length;
  function saveState() { if (opt.state) Object.assign(opt.state, {culture:s.culture, events:{...s.evt}, photo:s.hero, entered:s.entered}); }

  // ---------- static shell ----------
  root.classList.add('wcs-root');
  root.setAttribute('aria-labelledby', `${P}-h`);
  root.innerHTML = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs data-wcs-clips></defs></svg>
<div class="wcs-sec">
  <div class="wcs-inner">
    <div data-wcs-head style="display:flex;flex-direction:column;align-items:center;gap:1rem;max-width:60rem">
      <p data-t="eyebrow" style="margin:0;font-size:.75rem;letter-spacing:.16em;font-weight:600;color:#7A2E26"></p>
      <h2 id="${P}-h" class="wcs-h" data-t="h"></h2>
      <p data-t="intro" style="margin:0;font-size:1.0625rem;line-height:1.6;color:#5E514A;max-width:38rem"></p>
    </div>
    <div data-wcs-ctl style="display:flex;flex-direction:column;align-items:center;gap:1rem;width:100%;max-width:46rem;padding-top:.5rem">
      <div role="tablist" class="wcs-tabs" data-wcs-tabs style="display:flex;flex-wrap:wrap;gap:.25rem;padding:.3125rem;background:#F1E6D8;border-radius:1.5rem;width:100%;max-width:26rem"></div>
      <div class="wcs-evrow">
        <p id="${P}-evlabel" data-t="evLabel" style="margin:0;font-size:.75rem;font-weight:600;letter-spacing:.08em;color:#6B5D55"></p>
        <div role="radiogroup" aria-labelledby="${P}-evlabel" class="wcs-chips" data-wcs-chips style="display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center"></div>
      </div>
      <p class="wcs-disp" style="margin:0;font-style:italic;font-size:1.25rem;line-height:1.35;color:#6A4A3A"><span data-t="moodLabel" style="display:block;font-family:var(--wcs-font-body);font-style:normal;font-size:.6875rem;letter-spacing:.16em;font-weight:600;color:#7E5E40"></span><span data-wcs-mood></span></p>
      <p class="wcs-note" style="margin:0;font-size:.8125rem;line-height:1.55;color:#5E5048;max-width:40rem"><span data-t="note"></span><span data-wcs-malaynote></span></p>
      <p class="wcs-sr" aria-live="polite" data-wcs-live></p>
    </div>
  </div>
  <div class="wcs-sentinel" data-wcs-sentinel aria-hidden="true"></div>
  <p class="wcs-asset-status" role="status" hidden></p>
  <div class="wcs-stage" id="${P}-panel" role="tabpanel">
    <div class="wcs-desk wcs-frame" data-wcs-frame="desk" style="position:relative;border-radius:2.25rem;overflow:hidden;box-shadow:0 30px 80px rgba(70,30,20,.14)"></div>
    <div class="wcs-phone wcs-frame" data-wcs-frame="phone" style="border-radius:1.75rem 1.75rem 0 0;overflow:hidden"></div>
  </div>
  <div data-wcs-malaydemo style="display:flex;justify-content:center;padding:1.5rem 1.25rem 0"></div>
  <div style="height:3.5rem"></div>
</div>`;
  const $ = (sel) => root.querySelector(sel);
  const el = {
    clips: $('[data-wcs-clips]'), head: $('[data-wcs-head]'), ctl: $('[data-wcs-ctl]'), tabs: $('[data-wcs-tabs]'), chips: $('[data-wcs-chips]'),
    mood: $('[data-wcs-mood]'), malayNote: $('[data-wcs-malaynote]'), live: $('[data-wcs-live]'), stage: $(`#${P}-panel`),
    desk: $('[data-wcs-frame=desk]'), phone: $('[data-wcs-frame=phone]'), malayDemo: $('[data-wcs-malaydemo]'),
  };

  // ---------- helpers ----------
  function setRootClasses() {
    if (disposed) return;
    root.classList.remove('wcs-mode-entry', 'wcs-mode-culture', 'wcs-mode-event', 'wcs-mode-quick');
    root.classList.add('wcs-mode-' + s.mode);
    root.classList.toggle('wcs-wait', !s.entered);
    root.classList.toggle('wcs-skip', s.skip);
    root.classList.toggle('wcs-rm', reducedMotion() || document.documentElement.hasAttribute('data-reduce-motion'));
    root.dataset.culture=s.culture; root.dataset.celebration=s.evt[s.culture];
    root.dataset.motion=s.mode; root.dataset.entered=String(s.entered);
    saveState();
    root.setAttribute('lang', s.lang);
  }
  function motionFor(kind) {
    const t = now(); const quick = t - lastChange < QUICK_MS; lastChange = t;
    s.mode = quick ? 'quick' : kind; s.skip = false;
  }
  function pickAnchor() {
    let best = el.head;
    [el.head, el.ctl, el.stage].forEach((x) => { if (x.getBoundingClientRect().top <= 96) best = x; });
    return best;
  }
  // Keep the chosen element at the same screen position across a re-render (reading position).
  function keep(anchor, fn) {
    const top = anchor ? anchor.getBoundingClientRect().top : 0;
    fn();
    if (anchor?.isConnected && root.isConnected) { const d = anchor.getBoundingClientRect().top - top; if (Math.abs(d) > 0.5) window.scrollBy(0, d); }
  }

  // ---------- text ----------
  function renderText() {
    const t = T();
    root.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t[n.dataset.t]; });
    el.tabs.setAttribute('aria-label', t.cultureLabel);
    const c = s.culture, ev = s.evt[c];
    el.mood.textContent = D.moods[s.lang][`${c}.${ev}`];
    el.malayNote.textContent = c === 'malay' ? ' ' + t.malayNote : '';
    el.live.textContent = `${D.names[s.lang][c]} · ${D.eventLabels[s.lang][`${c}.${ev}`]}`;
    el.malayDemo.innerHTML = c === 'malay' ? demoLink('#7A2A22', '#FFFFFF') : '';
  }
  function demoLink(bg, fg) {
    const t = T(), href = D.demo[s.culture];
    return `<a href="${esc(href)}" target="_blank" rel="noopener" data-demo="${esc(href)}" style="display:inline-flex;align-items:center;gap:.375rem;min-height:2.75rem;padding:.5rem 1.25rem;border-radius:999px;font-size:.875rem;font-weight:600;text-decoration:none;background:${bg};color:${fg}">${esc(t.demo)} ${ARROW}<span class="wcs-sr">${esc(t.newTab)}</span></a>`;
  }

  // ---------- controls ----------
  function renderTabs() {
    el.tabs.innerHTML = D.cultures.map((k) => {
      const sel = k === s.culture;
      return `<button type="button" role="tab" id="${P}-tab-${k}" aria-selected="${sel}" aria-controls="${P}-panel" tabindex="${sel ? 0 : -1}" data-culture="${k}"
        style="flex:1 1 auto;min-height:2.875rem;padding:.5rem .875rem;border:0;border-radius:1.25rem;font:inherit;font-size:.9375rem;line-height:1.2;cursor:pointer;font-weight:${sel ? 600 : 500};background:${sel ? D.cultureAccent[k] : 'transparent'};color:${sel ? '#FFFFFF' : '#5A2A22'}">${esc(D.names[s.lang][k])}</button>`;
    }).join('');
    el.stage.setAttribute('aria-labelledby', `${P}-tab-${s.culture}`);
  }
  function renderChips() {
    const c = s.culture;
    el.chips.innerHTML = D.events[c].map((e) => {
      const sel = e === s.evt[c];
      return `<button type="button" role="radio" aria-checked="${sel}" tabindex="${sel ? 0 : -1}" data-event="${e}"
        style="min-height:2.75rem;padding:.5rem 1.125rem;border-radius:999px;font:inherit;font-size:.875rem;font-weight:500;line-height:1.25;cursor:pointer;background:${sel ? '#231815' : '#FFFDF9'};color:${sel ? '#FFFFFF' : '#3E2A24'};border:1px solid ${sel ? '#231815' : '#8F7A62'}">${esc(D.eventLabels[s.lang][`${c}.${e}`])}</button>`;
    }).join('');
  }

  // ---------- stage ----------
  const layerImgs = (st, lay) => lay.layers.map((L) => {
    const vars = `--t:${L.dur}ms;--d:${L.delay}ms;--e:${L.ease};` + Object.entries(L.vars).map(([k, v]) => `${k}:${v};`).join('');
    const cls = `wcs-l wcs-${L.anim}${L.cultureLevel ? ' wcs-cul' : ''}`;
    const src = art(L.file);
    if (L.anim === 'weave') {
      return `<img src="${src}" alt="" class="${cls} wcs-wa" style="${vars}"><img src="${src}" alt="" class="${cls} wcs-wb" style="${vars}--d:${L.delay + 90}ms;">`;
    }
    return `<img src="${src}" alt="" class="${cls}" data-layer="${L.name}" style="${vars}">`;
  }).join('');

  function photoSlots(key, layName, lay) {
    const t = T(), n = photoCount();
    if (!n) return '';
    return lay.photoSlots.map((sl, k) => {
      const j = (s.hero + k) % n, ph = opt.photos[j] || {};
      const cid = `${P}-clip-${key}-${layName}-${k}`;
      return `<button type="button" class="wcs-photo wcs-a wcs-ph" data-slot="${k}" data-photo="${j}" aria-label="${esc(fmt(t.openPhoto, j + 1, n))}"
        style="--t:${lay.photo.dur}ms;--d:${lay.photo.delay + k * 90}ms;position:absolute;left:${pct(sl.x, lay.width)};top:${pct(sl.y, lay.height)};width:${pct(sl.w, lay.width)};height:${pct(sl.h, lay.height)};padding:0;border:0;background:transparent;border-radius:.5rem">
        <img src="${esc(ph.src || '')}" alt="${esc(ph.alt || fmt(t.alt, j + 1, n))}" class="wcs-swap" srcset="${esc(ph.srcset || '')}" sizes="(max-width: 760px) 90vw, 600px" decoding="async" style="display:block;width:100%;height:100%;object-fit:cover;object-position:${esc(ph.objectPosition || D.photoObjectPosition[j] || '50% 40%')};clip-path:url(#${cid})"></button>`;
    }).join('');
  }
  function dots(lay) {
    const t = T(), n = photoCount();
    const b = Array.from({ length: n }, (_, i) => {
      const cur = s.hero === i;
      return `<button type="button" class="wcs-dot" data-dot="${i}" aria-label="${esc(fmt(t.photoOf, i + 1, n))}" aria-pressed="${cur}" style="width:32px;height:44px;padding:0;border:0;background:transparent;display:flex;align-items:center;justify-content:center;cursor:pointer;color:inherit"><span style="display:block;width:${cur ? 10 : 7}px;height:${cur ? 10 : 7}px;transform:rotate(45deg);border:1px solid currentColor;background:${cur ? 'currentColor' : 'transparent'}"></span></button>`;
    }).join('');
    return `<div class="wcs-a wcs-ph" style="--t:400ms;--d:${lay.photo.delay + 200}ms"><div role="group" aria-label="${esc(t.photosLabel)}" style="position:absolute;top:${pct(lay.dots.top, lay.height)};left:${pct(lay.dots.cx, lay.width)};transform:translateX(-50%);display:flex;color:#8A5E22">${b}</div></div>`;
  }
  function pending(st, align, dark, phone) {
    const t = T(), th = D.pendingTheme[st.culture][dark ? 'dark' : 'light'];
    return `<div style="display:flex;flex-direction:column;align-items:${align === 'left' ? 'flex-start' : 'center'};gap:.625rem;text-align:${align}">
<p style="margin:0;font-size:.6875rem;letter-spacing:.18em;font-weight:600;color:${th.eyebrow}">${esc(t.pEyebrow)}</p>
<p class="${phone ? 'wcs-ptitle-p' : 'wcs-ptitle'} wcs-disp" style="margin:0;font-weight:500;line-height:1.1;color:${th.title}">${esc(t.pTitle)}</p>
<p class="${phone ? 'wcs-pbody-p' : 'wcs-pbody'}" style="margin:0;line-height:1.55;color:${th.body};max-width:22rem">${esc(t.pBody)}</p>
<div style="margin-top:.25rem">${demoLink(th.btnBg, th.btnFg)}</div></div>`;
  }
  function block(layName) {
    const c = s.culture, ev = s.evt[c], st = D.states[`${c}.${ev}`], lay = st.layouts[layName];
    const W = lay.width, H = lay.height, phone = layName === 'phone';
    let inner;
    if (c === 'malay') {
      inner = `<div style="position:relative;aspect-ratio:${W} / ${H}${phone ? ';max-width:30rem;margin:0 auto' : ''}">${layerImgs(st, lay)}${photoSlots(st.artKey, layName, lay)}${dots(lay)}${photoCount() ? '' : `<p class="wcs-empty" role="status">${esc(s.lang === 'en' ? 'Photos are currently unavailable.' : 'Gambar belum tersedia buat masa ini.')}</p>`}</div>`;
    } else if (!phone) {
      const p = lay.pending;
      inner = `<div style="position:relative;aspect-ratio:${W} / ${H}">${layerImgs(st, lay)}<div style="position:absolute;left:${pct(p.x, W)};top:${pct(p.y, H)};width:${pct(p.w, W)}"><div class="wcs-a wcs-tx" style="--t:${lay.text.dur}ms;--d:${lay.text.delay}ms">${pending(st, p.align, p.dark, false)}</div></div></div>`;
    } else {
      const p = lay.pending;
      inner = `<div style="max-width:30rem;margin:0 auto"><div style="display:grid"><div style="grid-area:1 / 1;position:relative;aspect-ratio:${W} / ${H};align-self:start">${layerImgs(st, lay)}</div>
<div style="grid-area:1 / 1;position:relative;padding:calc(${(p.top / W * 100).toFixed(3)}% + .25rem) 2rem 1.25rem"><div class="wcs-a wcs-tx" style="--t:${lay.text.dur}ms;--d:${lay.text.delay}ms">${pending(st, 'center', p.dark, true)}</div></div></div>
<img src="${art(lay.bottomBand)}" alt="" width="${lay.bottomBandSize[0]}" height="${lay.bottomBandSize[1]}" style="display:block;width:100%;height:auto;aspect-ratio:${lay.bottomBandSize[0]} / ${lay.bottomBandSize[1]}"></div>`;
    }
    return `<div class="wcs-block" data-culture="${c}" data-event="${ev}" data-layout="${phone ? 'phone' : 'desk'}">${inner}</div>`;
  }
  function renderClips() {
    const c = s.culture; if (c !== 'malay') return;
    const st = D.states[`${c}.${s.evt[c]}`];
    el.clips.innerHTML = [layout].flatMap((ln) => st.layouts[ln].photoSlots.map((sl, k) =>
      `<clipPath id="${P}-clip-${st.artKey}-${ln}-${k}" clipPathUnits="objectBoundingBox"><path transform="scale(${1 / sl.w} ${1 / sl.h})" d="${archPoint(sl.w, sl.h)}"/></clipPath>`)).join('');
  }
  function renderStage() {
    if (disposed || !layout) return;
    const st = D.states[`${s.culture}.${s.evt[s.culture]}`];
    renderClips();
    el.desk.style.background = el.phone.style.background = st.stageBg;
    // Suppress CSS restart as the root's mode classes change, including on
    // detached old trees retained by an image/animation callback.
    for (const node of el.stage.querySelectorAll('*')) {
      node.style.animation='none'; node.style.transition='none';
      node.getAnimations?.().forEach(a => a.cancel());
    }
    const status=$('.wcs-asset-status'); status.hidden=true; status.textContent='';
    el.desk.replaceChildren(); el.phone.replaceChildren();
    el[layout].innerHTML = block(layout);
    el.desk.hidden=layout!=='desk'; el.phone.hidden=layout!=='phone';
    root.dataset.layout=layout;
    el.stage.querySelectorAll('.wcs-photo img').forEach(img => { img.width=600; img.height=800; });
  }
  // Photo change from the dots: swap images only (crossfade), do not replay the stage.
  function renderPhotos() {
    const t = T(), n = photoCount();
    if (!n) return;
    saveState();
    root.querySelectorAll('.wcs-photo').forEach((b) => {
      const k = +b.dataset.slot, j = (s.hero + k) % n, ph = opt.photos[j] || {};
      if (+b.dataset.photo === j) return;
      b.dataset.photo = j; b.setAttribute('aria-label', fmt(t.openPhoto, j + 1, n));
      const img = b.querySelector('img'); const fresh = img.cloneNode(false);
      b.disabled=false; fresh.style.visibility='';
      fresh.src = ph.src; fresh.srcset = ph.srcset || ''; fresh.alt=ph.alt || fmt(t.alt,j+1,n); fresh.style.objectPosition = ph.objectPosition || D.photoObjectPosition[j] || '50% 40%';
      img.replaceWith(fresh);
    });
    root.querySelectorAll('.wcs-dot').forEach((d) => {
      const cur = +d.dataset.dot === s.hero, sp = d.firstElementChild;
      d.setAttribute('aria-pressed', cur); sp.style.width = sp.style.height = cur ? '10px' : '7px'; sp.style.background = cur ? 'currentColor' : 'transparent';
    });
  }

  // ---------- actions ----------
  function selectCulture(c, focus) {
    if (disposed || !D.cultures.includes(c)) return;
    focus ||= root.contains(document.activeElement);
    if (c !== s.culture) {
      keep(el.ctl, () => { s.culture = c; motionFor('culture'); setRootClasses(); renderTabs(); renderChips(); renderText(); renderStage(); });
    }
    if (focus) root.querySelector(`[role=tab][data-culture="${c}"]`).focus({ preventScroll: true });
  }
  function selectEvent(e, focus) {
    if (disposed) return;
    const c = s.culture;
    if (!D.events[c].includes(e)) return;
    focus ||= root.contains(document.activeElement);
    if (e !== s.evt[c]) {
      keep(el.ctl, () => { s.evt[c] = e; motionFor('event'); setRootClasses(); renderChips(); renderText(); renderStage(); });
    }
    if (focus) root.querySelector(`[role=radio][data-event="${e}"]`).focus({ preventScroll: true });
  }
  function setLang(l) {
    if (disposed) return;
    l = l === 'en' ? 'en' : 'ms';
    if (l === s.lang) return;
    // Language change re-labels in place: culture, all three remembered events, photo position and scroll position are kept.
    keep(pickAnchor(), () => { s.lang = l; setRootClasses(); renderTabs(); renderChips(); renderText(); relabelStage(); });
  }
  function relabelStage() {
    // Re-render the stage without replaying the sequence.
    const prevSkip = s.skip; s.skip = true; setRootClasses(); renderStage();
    void root.offsetWidth; s.skip = prevSkip; setRootClasses();
    if (!prevSkip) root.querySelectorAll('.wcs-l,.wcs-a,.wcs-swap').forEach((n) => { n.getAnimations && n.getAnimations().forEach((a) => a.finish()); });
  }
  function settle() { if (disposed) return; s.skip = true; setRootClasses(); }
  function openViewer(j) {
    if (disposed || !opt.photos[j] || !opt.openPhoto) return;
    settle();
    viewer = opt.openPhoto(j, index => {
      if (disposed) return;
      s.hero = index; saveState(); renderPhotos();
    }, () => { viewer = null; });
  }
  function closeViewer() { viewer?.close(); viewer=null; }

  // ---------- events (delegated) ----------
  function onClick(e) {
    if (disposed) return;
    const tab = e.target.closest('[role=tab][data-culture]'); if (tab) return selectCulture(tab.dataset.culture, false);
    const chip = e.target.closest('[role=radio][data-event]'); if (chip) return selectEvent(chip.dataset.event, false);
    const dot = e.target.closest('.wcs-dot'); if (dot) { s.hero = +dot.dataset.dot; renderPhotos(); return; }
    const ph = e.target.closest('.wcs-photo'); if (ph) return openViewer(+ph.dataset.photo, ph);
  }
  function onKey(e) {
    if (disposed) return;
    const tab = e.target.closest('[role=tab]');
    if (tab) {
      const o = D.cultures, i = o.indexOf(tab.dataset.culture); let j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % o.length; else if (e.key === 'ArrowLeft') j = (i - 1 + o.length) % o.length;
      else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = o.length - 1;
      if (j >= 0) { e.preventDefault(); selectCulture(o[j], true); }
      return;
    }
    const chip = e.target.closest('[role=radio]');
    if (chip) {
      const l = D.events[s.culture], i = l.indexOf(chip.dataset.event); let j = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % l.length; else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + l.length) % l.length;
      else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = l.length - 1;
      if (j >= 0) { e.preventDefault(); selectEvent(l[j], true); }
    }
  }
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);

  // Only the active responsive composition is instantiated; hidden artwork is not fetched.
  function updateLayout() {
    if (disposed) return;
    const next = root.getBoundingClientRect().width >= 62 * parseFloat(getComputedStyle(root).fontSize) ? 'desk' : 'phone';
    if (next === layout) return;
    layout=next; s.skip ||= s.entered; setRootClasses(); renderStage();
  }
  const onPreference = () => { if (disposed) return; if (reducedMotion() || document.documentElement.hasAttribute('data-reduce-motion')) s.skip=true; setRootClasses(); updateLayout(); };
  const onVis = () => { if (document.hidden) settle(); };
  const onHide = () => settle();
  const assetError = event => {
    if (disposed || !root.contains(event.target) || event.target.tagName !== 'IMG') return;
    const image=event.target; image.style.visibility='hidden';
    if(image.closest('.wcs-photo')) { const button=image.closest('button');button.disabled=true;button.setAttribute('aria-label',s.lang==='en'?'Photo unavailable':'Gambar tidak tersedia'); }
    const status=$('.wcs-asset-status');status.hidden=false;
    status.textContent=s.lang==='en'?'Some images could not load. You can still change the style or try the demo.':'Sesetengah gambar tidak dapat dimuatkan. Anda masih boleh menukar gaya atau mencuba demo.';
  };
  root.addEventListener('error', assetError, true);
  root.classList.toggle('wcs-no-fan', !globalThis.CSS?.registerProperty);
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', onHide);
  window.addEventListener('resize', updateLayout);
  reducedQuery?.addEventListener('change', onPreference);
  preferenceObserver=new MutationObserver(onPreference);
  preferenceObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-reduce-motion','data-large','style']});
  if(typeof ResizeObserver==='function'){ resizeObserver=new ResizeObserver(updateLayout);resizeObserver.observe(root); }
  setRootClasses(); renderTabs(); renderChips(); renderText();
  frame(() => {
    updateLayout();
    if (typeof IntersectionObserver === 'function') {
      io=new IntersectionObserver(entries=>{
        if(disposed)return;
        const entry=entries[entries.length-1];
        if(entry.isIntersecting && !s.entered){lastChange=now();s.entered=true;setRootClasses();}
        else if(!entry.isIntersecting && s.entered)settle();
      },{threshold:0});
      io.observe($('[data-wcs-sentinel]'));
    }else{s.entered=true;setRootClasses();}
  });
  return {
    setLang,
    getState: () => ({ lang:s.lang,culture:s.culture,events:{...s.evt},photo:s.hero,entered:s.entered }),
    destroy() {
      if(disposed)return;
      closeViewer(); saveState(); disposed=true;
      io?.disconnect(); resizeObserver?.disconnect(); preferenceObserver?.disconnect();
      frames.forEach(cancelAnimationFrame);frames.clear();
      document.removeEventListener('visibilitychange',onVis);window.removeEventListener('pagehide',onHide);window.removeEventListener('resize',updateLayout);
      reducedQuery?.removeEventListener('change',onPreference);
      root.removeEventListener('click',onClick);root.removeEventListener('keydown',onKey);root.removeEventListener('error',assetError,true);
      (root.getAnimations?.({subtree:true}) || []).forEach(a=>a.cancel());
      root.replaceChildren();
    }
  };
}
