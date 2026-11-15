import { stripModel } from "./strip-draft.js";
import { h, icon } from './dom.js';
import { t, langSwitch } from './i18n.js';
import { soundSwitch, play } from './sound.js';
import { uiDialog } from './ui.js';
import { FRAME_NAMES, FRAME_BLURBS, framesFor, isStripFrame } from './frame-list.js';
import { stripVars } from './strip-styles.js';
import { layoutFor, layoutsFor } from './strip-layouts.js';
import { memoryCard } from './memory-card.js';
import { snapshotPresentation } from './memory-presentation.js';
import { cameraSource } from './camera-source.js';
import { captureOperations, CAPTURE_MODES, draftFor, keepDraft, restoreDraft, hasDraft, clearDraft } from './capture-session.js';
import { startRecording, captureBoomerang, supportsRecording } from './media.js';
import { runCountdown } from './countdown.js';
import { listen } from './captions.js';

const labels = { photo: 'Gambar', strip: 'Jalur gambar', boomerang: 'Boomerang', video: 'Video' };
const looks = { none: 'none', warm: 'sepia(0.25) saturate(1.2) brightness(1.04)', bw: 'grayscale(1) contrast(1.1)', film: 'contrast(0.92) sepia(0.18) saturate(0.9)' };
export function captureWorkspace({ event, session, mode, maxStrip, available, onBack, onNext, onGallery, onWish, onVoice, onLanguage, capacity, onEditStrip, targeted = false, onCaptured }) {
  const state = session.state, source = cameraSource(), operations = captureOperations();
  let cancelReady=()=>{};
  let disposed = false, permission = 0, ready = false, stage = '', error = '', dialog = null, card = null, clipUrl = '', micNeeded = false, limit = null;
  const enabled = framesFor(event), frames = m => enabled.filter(id => m === 'strip' ? isStripFrame(id) : !isStripFrame(id));
  const allowed = m => available(m) && !limit?.closed && !limit?.allBlocked && !(limit?.photosBlocked && ['photo','strip'].includes(m));
  keepDraft(session, state); restoreDraft(session, mode, frames(mode)[0] || 'none'); session.view = 'camera';
  const root = h('section', { class: 'wk-ui wk-capture', 'data-event-theme': '' });
  const video = h('video', { autoplay: true, muted: true, playsinline: true, 'aria-label': t('Pratonton kamera') }); video.muted = true;
  const photo = h('img', { alt: t('Gambar dalam draf'), hidden: true });
  const overlay = h('div', { class: 'wk-capture-overlay', 'aria-hidden': 'true' });
  const mat = h('div', { class: 'wk-capture-mat' }, h('div', { class: 'wk-capture-media' }, video, photo, overlay), h('div', { class: 'wk-capture-footer' }));
  const result = h('div', { class: 'wk-capture-result', hidden: true });
  const counter = h('div', { class: 'wk-capture-count', hidden: true, 'aria-live': 'assertive' });
  const status = h('div', { class: 'wk-capture-status', role: 'status' });
  const stageLabel = h('span', { class: 'wk-capture-tag' });
  const clock = h('span', { class: 'wk-capture-clock', 'aria-live': 'off' });
  const flash = h('i', { class: 'wk-capture-flash', 'aria-hidden': 'true' });
  const cameraStage = h('div', { class: 'wk-capture-stage' }, mat, result, flash, stageLabel, clock, counter, status);
  // restart a one-shot CSS animation (the flash, the print developing, the stage turning to another mode)
  const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const modeIcons = { photo: 'camera', strip: 'strip', boomerang: 'boomerang', video: 'video' };
  let lastFrame = '', lastShots = 0;
  new MutationObserver(() => { if (!counter.hidden && counter.textContent) kick(counter, 'tick'); }).observe(counter, { childList: true, characterData: true, subtree: true });
  const tray = h('div', { class: 'wk-capture-shots', 'aria-label': t('Gambar dalam draf') });
  const context = h('div', { class: 'wk-capture-context' });
  const hint = h('p', { class: 'wk-capture-hint', role: 'status' });
  const gallery = button('Muat naik gambar', () => interrupt(async () => {
    if (hasDraft(current()) && await ask('Ganti draf dengan gambar galeri?', [['continue','Simpan draf'],['replace','Pilih gambar lain']]) !== 'replace') return;
    if (!disposed) onGallery();
  }), 'images');
  const shutter = button('Ambil gambar', () => shoot()); shutter.classList.add('wk-capture-shutter');
  const flip = button('Tukar kamera', () => interrupt(async () => { state.facing = state.facing === 'user' ? 'environment' : 'user'; save(); await connect(); }), 'flip');
  const modeBar = h('div', { class: 'wk-capture-modes', role: 'tablist', 'aria-label': t('Mod kamera') });
  const tabs = CAPTURE_MODES.map(id => {
    const tab = h('button', { type: 'button', role: 'tab', 'aria-controls':'capture-panel', id: `capture-mode-${id}`, onclick: () => { if (allowed(id)) interrupt(() => switchMode(id)); }, onkeydown: e => {
      const order = CAPTURE_MODES.filter(allowed), pos = order.indexOf(id); let next;
      if (['ArrowRight','ArrowDown'].includes(e.key)) next = order[(pos+1)%order.length];
      if (['ArrowLeft','ArrowUp'].includes(e.key)) next = order[(pos-1+order.length)%order.length];
      if (e.key === 'Home') next = order[0]; if (e.key === 'End') next = order.at(-1);
      if (next) { e.preventDefault(); interrupt(() => { switchMode(next); tabs[CAPTURE_MODES.indexOf(next)].focus(); }); }
    } }, t(labels[id])); return tab;
  }); modeBar.append(...tabs);
  const tools = h('aside', { class: 'wk-capture-tools' });
  const main = h('div', { class: 'wk-capture-main', id:'capture-panel', role:'tabpanel' }, cameraStage, tray, context,
    h('div', { class: 'wk-capture-controls' }, gallery, shutter, flip), modeBar, hint);
  root.append(h('header', { class: 'wk-capture-header' }, button('Kembali', () => interrupt(onBack), 'back'), h('div', {class:'wk-capture-event'}, h('h1', {}, `${event.couple.first} & ${event.couple.second}`), h('p', {}, [event.name,event.dateLabel].filter(Boolean).join(' · '))), soundSwitch({ compact:true }), langSwitch(() => interrupt(onLanguage))), h('div', { class: 'wk-capture-columns' }, main, tools));
  function button(label, action, ico) { return h('button', { type:'button', class:'wk-btn', 'aria-label':t(label), onclick:action }, ico ? icon(ico) : null, t(label)); }
  function save() { keepDraft(session,state); }
  const current = () => draftFor(session,state.type,state.frame);
  const complete = () => !targeted && (['video','boomerang'].includes(state.type) ? Boolean(current().blob) : current().shots.length >= (state.type === 'strip' ? state.stripCount : 1));
  function ask(title, choices) {
    if (dialog || disposed) return Promise.resolve('continue');
    return new Promise(resolve => {
      let answer = 'continue';
      const actions = choices.map(([key,label]) => button(label, () => { answer=key; dialog.close(key); }));
      dialog = uiDialog({ title:t(title), alert:true, actions, onClose:() => { const old=dialog; dialog=null; old?.el.remove(); resolve(answer); } });
      dialog.open({ initialFocus:actions[0] });
    });
  }
  async function interrupt(action) {
    const op = operations.current;
    if (op) {
      const choices = op.kind === 'recording' ? [['continue','Teruskan rakaman'],['keep','Henti dan simpan klip'],['discard','Buang rakaman dan teruskan']] : op.kind === 'encoding' ? [['continue','Tunggu klip siap'],['discard','Buang dan teruskan']] : [['continue','Teruskan kira detik'],['discard','Henti kira detik dan teruskan']];
      const answer = await ask('Rakaman belum selesai',choices);
      if (disposed || answer === 'continue') return false;
      if (answer === 'keep') { op.stop?.(); await op.done; if (op.failed) return false; }
      else { operations.cancel(); if (op.saved && state.type === op.mode) { Object.assign(state,op.before); save(); } }
      if (disposed) return false;
    }
    save(); await action(); return true;
  }
  async function connect() {
    cancelReady();
    const token = ++permission; ready=false; error=''; micNeeded=state.type === 'video'; stage='permission'; paint();
    try {
      if (['video','boomerang'].includes(state.type) && !supportsRecording()) throw Object.assign(new Error('Unsupported'),{name:'RecordingUnsupported'});
      const stream = await source.ensure(state.facing, micNeeded);
      if (disposed || token !== permission) return;
      video.srcObject=stream; video.style.transform=state.facing === 'user' ? 'scaleX(-1)' : 'none';
      await video.play();
      if (disposed || token !== permission) return;
      ready=Boolean(video.videoWidth && video.videoHeight); stage='';
      if (!ready) { await new Promise(resolve => { const done=()=>{video.removeEventListener('loadeddata',done);clearTimeout(timer);resolve();}; const timer=setTimeout(done,5000);cancelReady=done;video.addEventListener('loadeddata',done,{once:true}); }); }
      if (disposed || token !== permission) return;
      ready=Boolean(video.videoWidth && video.videoHeight && stream.getVideoTracks().some(track=>track.readyState==='live'));
      if (!ready) throw new Error('Camera not ready');
      for (const track of stream.getTracks()) track.onended=()=>{if(!disposed && token===permission){operations.cancel();stage='';ready=false;error=t('Kamera atau mikrofon terputus. Cuba lagi.');paint();}};
    } catch (err) {
      if (disposed || token !== permission || err.name === 'AbortError') return;
      stage='';
      error=t(err.name === 'RecordingUnsupported' ? 'Pelayar ini tidak menyokong rakaman video. Guna gambar atau cuba pelayar lain.' : err.name === 'NotAllowedError' ? (micNeeded && source.video ? 'Mikrofon tidak dibenarkan. Benarkan mikrofon untuk video, atau pilih Gambar.' : 'Akses kamera tidak dibenarkan. Benarkan kamera dalam tetapan pelayar, atau muat naik gambar.') : err.name === 'NotFoundError' ? 'Kamera atau mikrofon tidak ditemui. Sambungkan peranti atau pilih cara lain.' : err.name === 'NotSupportedError' ? 'Kamera tidak tersedia dalam pelayar ini. Muat naik gambar atau tulis ucapan.' : 'Kamera belum sedia. Cuba lagi atau muat naik gambar.');
    }
    if (!disposed && token === permission) paint();
  }
  async function switchMode(next) {
    if (disposed || state.type===next || !allowed(next)) return;
    save(); operations.cancel(); restoreDraft(session,next,frames(next)[0] || 'none'); error=''; stage=''; lastFrame=''; lastShots=current().shots.length; paint(); kick(cameraStage,'swap'); await connect();
  }
  async function discard() {
    if (await ask('Buang draf ini?', [['continue','Simpan draf'],['discard','Buang draf']]) !== 'discard' || disposed) return;
    const mode=state.type; clearDraft(session,mode); restoreDraft(session,mode,frames(mode)[0]||'none'); paint();
  }
  async function shoot() {
    const active = operations.current;
    if (active) { if(active.kind==='countdown'){operations.cancel();stage='';paint();} else if(active.kind==='recording')active.stop?.(); return; }
    if (!allowed(state.type)) return;
    if (complete()) { save(); onNext(state.type); return; }
    if (!ready) return;
    const op=operations.begin('countdown'), mode=state.type;
    op.mode=mode;op.before={photos:[...state.photos],blob:state.blob,captions:state.captions,clientId:state.clientId,presentationId:state.presentationId,presentation:state.presentation};
    op.done=(async()=>{
      let speech=null;
      try {
        stage=state.timer?'countdown':'';paint();
        await runCountdown(state.timer,counter,{signal:op.signal,loud:state.group,onTick:()=>{}});
        if (!op.valid() || disposed) return;
        if (mode==='photo' || mode==='strip') {
          const canvas=Object.assign(document.createElement('canvas'),{width:video.videoWidth,height:video.videoHeight}),ctx=canvas.getContext('2d');
          if (!canvas.width || !canvas.height) throw new Error('Camera not ready');
          if(state.facing==='user'){ctx.translate(canvas.width,0);ctx.scale(-1,1);} ctx.drawImage(video,0,0);
          const url=canvas.toDataURL('image/jpeg',.9); if(onCaptured?.(url)) return; state.photos.push(url); state.clientId=null; state.presentationId=null; save(); op.saved=true; play('shutter'); kick(flash,'go'); kick(mat,'develop');
        } else {
          op.kind='recording';stage='recording';clock.textContent=mode==='video'?`0 / ${event.videoMaxSeconds||15}s`:t('Merakam…');paint();
          if (mode==='video') {
            speech=listen();
            const rec=startRecording(video.srcObject,{signal:op.signal,maxSeconds:event.videoMaxSeconds||15,onTick:s=>{if(op.valid()&&!disposed)clock.textContent=`${s.toFixed(1)} / ${event.videoMaxSeconds||15}s`;}});
            op.stop=rec.stop;const result=await rec.done;
            if(!op.valid()||disposed)return;state.blob=result.blob;state.captions=speech.stop();speech=null;
          } else {
            let stop=false;op.stop=()=>{stop=true;};
            const blob=await captureBoomerang(video,{signal:op.signal,mirror:state.facing==='user',shouldStop:()=>stop,onStage:s=>{if(op.valid()&&!disposed){stage=s==='encode'?'encoding':'recording';op.kind=stage;paint();}}});
            if(!op.valid()||disposed)return;state.blob=blob;
          }
          state.clientId=null;state.presentationId=null;save();op.saved=true;
        }
      } catch(err) { if(err.name!=='AbortError' && op.valid()&&!disposed){op.failed=true;error=t('Rakaman gagal. Draf sebelumnya disimpan. Cuba lagi.');} }
      finally { speech?.stop(); if(op.valid()&&!disposed){operations.finish(op);stage='';paint();} }
    })();
    await op.done;
  }
  function paint() {
    if(disposed)return;
    const focused = document.activeElement, focusLabel = root.contains(focused) ? focused.getAttribute('aria-label') : null;
    const mode=state.type,draft=current(),busy=Boolean(operations.current),done=complete();
    root.dataset.mode=mode;root.dataset.operation=operations.current?.kind || 'idle';
    main.setAttribute('aria-labelledby',`capture-mode-${mode}`);
    tabs.forEach((tab,i)=>{const id=CAPTURE_MODES[i];tab.setAttribute('aria-selected',String(id===mode));tab.setAttribute('aria-disabled',String(!allowed(id)));tab.tabIndex=id===mode?0:-1;tab.replaceChildren(...[icon(modeIcons[id]),h('span',{},t(labels[id])),hasDraft(session.drafts[id])?h('i',{class:'wk-capture-dot','aria-hidden':'true'}):null].filter(Boolean));tab.setAttribute('aria-label',t(labels[id])+(hasDraft(session.drafts[id])?` · ${t('Draf disimpan dalam lawatan ini')}`:''));});
    card?.dispose();card=null;if(clipUrl){URL.revokeObjectURL(clipUrl);clipUrl='';}result.replaceChildren();
    const clip=['video','boomerang'].includes(mode),last=draft.shots.at(-1);
    mat.hidden=clip&&done;result.hidden=!(clip&&done);
    video.hidden=!clip && mode==='photo' && Boolean(last); photo.hidden=clip||mode!=='photo'||!last;
    if(last)photo.src=last.url;photo.style.filter=video.style.filter=looks[state.look]||'none';
    mat.dataset.frame=state.frame;mat.style.cssText=mode==='strip'?stripVars(state.frame,event.theme):'';
    overlay.replaceChildren(...(state.frame==='custom'&&event.frameOverlayUrl?[h('img',{src:event.frameOverlayUrl,alt:''})]:[]));
    mat.querySelector('.wk-capture-footer').textContent=state.frame==='none'||state.frame==='custom'?'':`${event.couple.first} & ${event.couple.second} · ${event.dateLabel||''}`;
    if(clip&&done){clipUrl=URL.createObjectURL(draft.blob);card=memoryCard({type:mode,mediaUrl:clipUrl,frame:state.frame,presentation:snapshotPresentation(event,{type:mode,frame:state.frame}),frameOverlayUrl:event.frameOverlayUrl,name:state.name},{event});result.append(card.el);}
    tray.replaceChildren(...draft.shots.map((shot,i)=>h('img',{src:shot.url,alt:t('Gambar {i}',{i:i+1}),'data-shot-id':shot.id})));tray.style.visibility=mode==='strip'?'visible':'hidden';
    stageLabel.textContent=`${t(labels[mode])} · ${mode==='strip'?`${draft.shots.length}/${state.stripCount} · `:''}${t(FRAME_NAMES[state.frame]||'Tiada')}`;
    clock.hidden=!['recording','encoding'].includes(stage);if(stage==='encoding')clock.textContent=t('Menyediakan klip…');
    const message=error|| (stage==='permission'?t(micNeeded?'Menyediakan kamera dan mikrofon…':'Menyediakan kamera…'):stage==='encoding'?t('Menyediakan klip…'):'');
    status.replaceChildren(...[message?h('p',{},message):null,error?button('Cuba lagi',()=>connect()):null].filter(Boolean));status.hidden=!message;
    const label=busy?(operations.current.kind==='countdown'?'Batal kira detik':operations.current.kind==='encoding'?'Menyediakan klip…':'Henti rakaman'):done?'Seterusnya':clip?'Mula rakam':'Ambil gambar';
    shutter.dataset.kind=busy?(operations.current.kind==='recording'?'stop':'busy'):done?'next':clip?'record':'photo';shutter.replaceChildren(h('i',{class:'wk-capture-core','aria-hidden':'true'}),...[h('span',{class:'wk-capture-shutter-label'},t(label)),done&&!busy?icon('arrow'):null].filter(Boolean));shutter.setAttribute('aria-label',t(label));shutter.title=t(label);shutter.disabled=!allowed(mode)||(!ready&&!done)||stage==='permission'||stage==='encoding';
    gallery.disabled=clip;gallery.title=clip?t('Import video dari galeri belum tersedia.'):'';flip.disabled=busy;gallery.setAttribute('aria-describedby','capture-hint');
    hint.id='capture-hint';hint.textContent=!available(mode)?t('Mod ini tidak tersedia untuk majlis ini.'):!allowed(mode)?t('Muat naik ditutup atau had kiriman dicapai.'):clip?t(done?'Draf klip disimpan. Semak sebelum menghantar.':mode==='boomerang'?'Boomerang tanpa bunyi. Tekan untuk rakam sekitar 1.5 saat.':'Video memerlukan mikrofon. Import video dari galeri belum tersedia.'):t(done?'Draf disimpan. Semak sebelum menghantar.':'Ambil gambar. Menukar bingkai tidak memadam draf.');
    const options=frames(mode),select=h('select',{'aria-label':t('Bingkai kenangan'),disabled:busy,onchange:e=>{state.frame=e.target.value;save();paint();}},options.map(id=>h('option',{value:id,selected:id===state.frame},t(FRAME_NAMES[id]))));
    context.replaceChildren(h('label',{},t(mode==='strip'?'Kertas jalur':'Bingkai'),select));
    if(mode==='strip'){
      const count=h('select',{'aria-label':t('Bilangan gambar'),disabled:busy,onchange:e=>{const n=Number(e.target.value);if(n<draft.shots.length){save();onEditStrip?.(n);return;}const model=stripModel(draft,maxStrip);model.count(n);state.stripCount=model.draft.stripCount;state.stripLayout=model.draft.stripLayout;state.photos=model.draft.photos;save();paint();}},Array.from({length:maxStrip},(_,i)=>h('option',{value:i+1,selected:state.stripCount===i+1},String(i+1))));
      context.append(h('label',{},t('Bilangan gambar'),count));
      const layout=h('select',{'aria-label':t('Susun atur'),disabled:busy,onchange:e=>{state.stripLayout=e.target.value;save();}},layoutsFor(state.stripCount).map(l=>h('option',{value:l.id,selected:layoutFor(state.stripCount,state.stripLayout).id===l.id},t(l.name))));context.append(h('label',{},t('Susun atur'),layout));
    }
    if(mode!=='strip') for(const label of ['Bilangan gambar','Susun atur']) context.append(h('label',{class:'wk-capture-reserved','aria-hidden':'true'},t(label),h('select',{disabled:true,tabindex:-1},h('option',{},'—'))));
    const timer=button('Pemasa',()=>{const choices=clip?[0,3,5]:[0,3,5,10];state.timer=choices[(choices.indexOf(state.timer)+1)%choices.length];save();paint();},'timer');timer.textContent=`${t('Pemasa')} · ${state.timer?`${state.timer}s`:t('Tiada')}`;timer.disabled=busy;
    const group=button('Kumpulan',()=>{state.group=!state.group;if(state.group&&state.timer<5)state.timer=clip?5:10;save();paint();},'users');group.setAttribute('aria-pressed',String(Boolean(state.group)));group.disabled=busy;
    // desktop: the frames as a list of cards with a swatch and a few words (as on the capture board); a phone keeps the compact selector in the context row
    const frameList=h('div',{class:'wk-capture-frames',role:'radiogroup','aria-label':t(mode==='strip'?'Kertas jalur':'Bingkai kenangan')},options.map(id=>h('button',{type:'button',class:'wk-capture-frame'+(id===state.frame?' on':''),role:'radio','aria-checked':String(id===state.frame),disabled:busy,'aria-label':t(FRAME_NAMES[id]),onclick:()=>{if(id===state.frame)return;state.frame=id;save();paint();}},
      h('span',{class:'wk-capture-sw','data-frame':id,'aria-hidden':'true'}),h('span',{class:'wk-capture-fn'},h('strong',{},t(FRAME_NAMES[id])),FRAME_BLURBS[id]?h('small',{},t(FRAME_BLURBS[id])):null))));
    const toolNodes=[mode==='strip'?button('Sunting jalur',()=>interrupt(()=>onEditStrip?.())):null,h('h2',{},t('Pilihan kamera')),h('p',{class:'wk-capture-eyebrow'},t(mode==='strip'?'Kertas jalur':'Bingkai kenangan')),frameList,h('p',{class:'wk-capture-note'},t('Hanya bingkai yang dibenarkan pasangan disenaraikan, mengikut susunan mereka. Gambar anda kekal jika bingkai ditukar.')),h('div',{class:'wk-capture-options'},timer,group),h('p',{},t('Draf disimpan dalam lawatan ini. Muat semula atau tutup halaman akan membuang draf yang belum dihantar.')),
      h('p',{class:'wk-capture-eyebrow'},t('Draf dalam lawatan ini')),
      ...CAPTURE_MODES.filter(id=>available(id)).map(id=>h('div',{class:'wk-capture-draft'},h('span',{},t(labels[id])),hasDraft(session.drafts[id])?button(id===mode?'Buang draf':'Buka draf',()=>interrupt(()=>id===mode?discard():switchMode(id))):h('span',{class:'wk-capture-none'},t('Tiada lagi')))),
      h('div',{class:'wk-capture-secondary'},button('Tulis ucapan',()=>interrupt(onWish),'pen'),button('Nota suara',()=>interrupt(onVoice),'mic')),
      done&&clip?button('Main / Henti',()=>{if(card?.media?.paused)card.media.play().catch(()=>{});else card?.pause();}):null];
    tools.replaceChildren(...toolNodes.filter(Boolean));
    if(lastFrame&&lastFrame!==`${mode}:${state.frame}`)kick(mat,'reframe');lastFrame=`${mode}:${state.frame}`;
    if(draft.shots.length>lastShots&&tray.lastElementChild)tray.lastElementChild.classList.add('fresh');lastShots=draft.shots.length;gallery.title=gallery.title||t('Muat naik gambar');flip.title=t('Tukar kamera');
    if (focusLabel && !focused.isConnected) [...root.querySelectorAll('[aria-label]')].find(el => el.getAttribute('aria-label') === focusLabel)?.focus({ preventScroll:true });
  }
  const refreshCapacity=async()=>{try{const value=await capacity?.();if(!disposed){limit=value;paint();}}catch{/* backend still enforces capacity */}};
  const capacityTimer=setInterval(refreshCapacity,10000);refreshCapacity();paint();connect();
  return {el:root, guard:()=>interrupt(()=>{}), dispose(){if(disposed)return;save();disposed=true;permission++;cancelReady();operations.cancel();dialog?.destroy();source.dispose();video.pause();video.srcObject=null;card?.dispose();if(clipUrl)URL.revokeObjectURL(clipUrl);clearInterval(capacityTimer);}};
}
