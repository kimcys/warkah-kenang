import { displayNames } from "./names.js";
import {flowFeedback} from "./flow-feedback.js";
import { captureGrid, captureSlots, activeCaptureCell } from "./capture-grid.js";
import { reducedMotion, setReducedMotion } from "./motion.js";
import { stripThumbnail } from "./strip-thumbnail.js";
import { stripModel } from "./strip-draft.js";
import { h, icon } from './dom.js';
import { t, langSwitch } from './i18n.js';
import { soundSwitch } from './sound.js';
import { uiDialog } from './ui.js';
import { FRAME_NAMES, FRAME_BLURBS, framesFor, isStripFrame, SELFIE_FRAMES } from './frame-list.js';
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
export function captureWorkspace({ event, session, mode, maxStrip, available, onBack, onNext, onGallery, onWish, onVoice, onLanguage, capacity, onEditStrip, targeted = false, targetCell = null, onCaptured, onRecovery, canLook = true, canName = true }) {
  const state = session.state, source = cameraSource(), operations = captureOperations();
  let cancelReady=()=>{};
  let disposed = false, permission = 0, ready = false, stage = '', error = '', dialog = null, card = null, clipUrl = '', micNeeded = false, limit = null;
  // A selfie (photo mode) is always the white Polaroid; strips and clips keep the frames the host offers.
  const enabled = framesFor(event), frames = m => m === 'photo' ? SELFIE_FRAMES : enabled.filter(id => m === 'strip' ? isStripFrame(id) : !isStripFrame(id));
  const allowed = m => available(m) && !limit?.closed && !limit?.allBlocked && !(limit?.photosBlocked && ['photo','strip'].includes(m));
  keepDraft(session, state); restoreDraft(session, mode, frames(mode)[0] || 'none'); if (mode === 'photo' && !SELFIE_FRAMES.includes(state.frame)) state.frame = SELFIE_FRAMES[0]; state.look = 'none'; session.view = 'camera';
  const root = h('section', { class: 'wk-ui wk-capture', 'data-event-theme': '' });
  const feedback=flowFeedback(root);
  const video = h('video', { autoplay: true, muted: true, playsinline: true, 'aria-label': t('Pratonton kamera') }); video.muted = true;
  const liveCell = h('div', { class: 'wk-capture-live-cell' }, video);
  const gridCells = h('div', { class: 'wk-capture-grid-cells', 'aria-hidden': 'true' });
  const photo = h('img', { alt: t('Gambar dalam draf'), hidden: true });
  const overlay = h('div', { class: 'wk-capture-overlay', 'aria-hidden': 'true' });
  const pills = h('div', { class: 'wk-capture-pills' });
  const mat = h('div', { class: 'wk-capture-mat' }, h('div', { class: 'wk-capture-media' }, gridCells, liveCell, photo, overlay, pills), h('div', { class: 'wk-capture-footer' }));
  const result = h('div', { class: 'wk-capture-result', hidden: true });
  const counter = h('div', { class: 'wk-capture-count', hidden: true, 'aria-live': 'assertive' });
  const status = h('div', { class: 'wk-capture-status', role: 'status' });
  const stageLabel = h('span', { class: 'wk-capture-tag' });
  const clock = h('span', { class: 'wk-capture-clock', 'aria-live': 'off' });
  const timerPill = h('span', { class: 'wk-capture-tag wk-capture-timer', hidden: true }, icon('clock'), h('b', {}));
  pills.append(stageLabel, timerPill);
  const flash = h('i', { class: 'wk-capture-flash', 'aria-hidden': 'true' });
  const cameraStage = h('div', { class: 'wk-capture-stage' }, mat, result, flash, clock, counter, status);
  // restart a one-shot CSS animation (the flash, the print developing, the stage turning to another mode)
  const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const modeIcons = { photo: 'camera', strip: 'strip', boomerang: 'boomerang', video: 'video' };
  let lastFrame = '', lastShots = 0;
  const countdownObserver = new MutationObserver(() => { if (!disposed && !counter.hidden && counter.textContent) kick(counter, 'tick'); });
  countdownObserver.observe(counter, { childList: true, characterData: true, subtree: true });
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
  const rail = h('nav', { class: 'wk-capture-rail', 'aria-label':t('Pilihan kamera') });
  const panelNames={frame:'Bingkai kenangan',layout:'Susun atur jalur',timer:'Pemasa',more:'Lagi pilihan'};
  let sheet=null,sheetKey='',sheetBody=null,panels={},grid=null,railMeasure='';
  const panelButtons = Object.entries(panelNames).map(([key,label])=>{
    const control=button(label,()=>openTool(key),{frame:'frame',layout:'strip',timer:'clock',look:'edit',more:'plus'}[key]);
    control.classList.add('wk-capture-tool');control.dataset.tool=key;control.setAttribute('aria-haspopup','dialog');return control;
  });rail.append(...panelButtons);
  let railOpen=true;const railToggle=h('button',{type:'button',class:'wk-btn wk-capture-rail-toggle','aria-expanded':'true',onclick:()=>{railOpen=!railOpen;rail.dataset.open=String(railOpen);paintToggle();}});
  const paintToggle=()=>{railToggle.setAttribute('aria-expanded',String(railOpen));railToggle.replaceChildren(icon('arrow'),t(railOpen?'Tutup':'Pilihan'));};
  rail.dataset.open='true';paintToggle();rail.append(railToggle);
  const close=button('Kembali',()=>interrupt(onBack),'close');close.classList.add('wk-capture-close');
  const settings=button('Pilihan kamera',()=>openTool('more'),'more');settings.classList.add('wk-capture-settings');settings.setAttribute('aria-haspopup','dialog');
  const top=h('header',{class:'wk-capture-header'},close,h('div',{class:'wk-capture-event'},h('h1',{},`${displayNames(event.couple.first, event.couple.second)}`),h('p',{},[event.name,event.dateLabel].filter(Boolean).join(' · '))),settings);
  cameraStage.append(top,rail,tray,h('div',{class:'wk-capture-controls'},gallery,shutter,flip));
  const main = h('div', { class: 'wk-capture-main', id:'capture-panel', role:'tabpanel' }, cameraStage, modeBar, hint);
  root.append(h('div', { class: 'wk-capture-columns' }, main, tools));
  function closeTool(){sheet?.close('cancel');}
  function openTool(key){
    if(disposed||sheet||!panels[key])return;
    sheetKey=key;sheetBody=h('div',{class:'wk-capture-sheet-body'},panels[key]);
    sheet=uiDialog({title:t(panelNames[key]),content:sheetBody,onClose:()=>{const previous=sheet;sheet=null;sheetKey='';previous?.el.remove();if(!disposed)paint();}});
    sheet.el.classList.add('wk-capture-sheet');root.append(sheet.el);sheet.open();panelButtons.forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.tool===key)));
  }
  function fitGrid(){
    root.style.setProperty('--wk-capture-head',`${top.offsetHeight}px`);
    const metric=`${rail.clientWidth}:${getComputedStyle(panelButtons[0]).fontSize}:${document.documentElement.lang}`;
    if(root.isConnected&&metric!==railMeasure){
      const probe=rail.cloneNode(true);probe.setAttribute('aria-hidden','true');probe.inert=true;probe.style.cssText='visibility:hidden;position:absolute;left:-10000px;top:0';
      [...probe.children].forEach(el=>el.hidden=false);root.append(probe);
      root.style.setProperty('--wk-capture-rail',`${probe.offsetHeight}px`);probe.remove();railMeasure=metric;
    }
    const media=mat.querySelector('.wk-capture-media');
    const css=getComputedStyle(mat),w=Math.max(1,mat.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)),height=Math.max(1,mat.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom));
    if(state.type!=='strip'||!grid){
      const vw=video.videoWidth,vh=video.videoHeight;
      if(vw&&vh){const k=Math.min(w/vw,height/vh);media.style.width=`${Math.floor(vw*k)}px`;media.style.height=`${Math.floor(vh*k)}px`;}else{media.style.width='';media.style.height='';}
      return;
    }
    const scale=Math.min(w/grid.width,height/grid.height);media.style.width=`${grid.width*scale}px`;media.style.height=`${grid.height*scale}px`;
  }
  video.addEventListener('loadedmetadata',()=>fitGrid());video.addEventListener('resize',()=>fitGrid());
  const resizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(fitGrid):null;
  resizeObserver?.observe(mat);resizeObserver?.observe(top);resizeObserver?.observe(rail);if(!resizeObserver)window.addEventListener('resize',fitGrid);
  function button(label, action, ico) { return h('button', { type:'button', class:'wk-btn', 'aria-label':t(label), onclick:action }, ico ? icon(ico) : null, t(label)); }
  function save() { keepDraft(session,state); }
  const current = () => draftFor(session,state.type,state.frame);
  const complete = () => !(targeted && state.type==='strip') && (['video','boomerang'].includes(state.type) ? Boolean(current().blob) : current().shots.length >= (state.type === 'strip' ? state.stripCount : 1));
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
    feedback.settle();closeTool();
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
    feedback.settle();const token = ++permission; ready=false; error=''; micNeeded=state.type === 'video'; stage='permission'; paint();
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
          const url=canvas.toDataURL('image/jpeg',.9);if(!op.valid()||disposed)return; if(mode==='strip'&&onCaptured?.(url)) return; state.photos.push(url); state.clientId=null; state.presentationId=null; save(); op.saved=true;feedback.capture(current().shots.at(-1).id,flash,mat);
        } else {
          op.kind='recording';stage='recording';clock.textContent=mode==='video'?`0 / ${event.videoMaxSeconds||30}s`:t('Merakam…');paint();
          if (mode==='video') {
            speech=listen();
            const rec=startRecording(video.srcObject,{signal:op.signal,maxSeconds:event.videoMaxSeconds||30,onTick:s=>{if(op.valid()&&!disposed){clock.textContent=`${s.toFixed(1)} / ${event.videoMaxSeconds||30}s`;shutter.style.setProperty('--p',String(Math.min(1,s/(event.videoMaxSeconds||30))));}}});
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
    liveCell.hidden=mode==='photo'&&Boolean(last);
    if(last)photo.src=last.url;photo.style.filter=video.style.filter='none';
    mat.dataset.frame=state.frame;mat.style.cssText=mode==='strip'?stripVars(state.frame,event.theme):'';
    overlay.replaceChildren(...(state.frame==='custom'&&event.frameOverlayUrl?[h('img',{src:event.frameOverlayUrl,alt:''})]:[]));
    mat.querySelector('.wk-capture-footer').textContent=state.frame==='none'||state.frame==='custom'?'':`${displayNames(event.couple.first, event.couple.second)} · ${event.dateLabel||''}`;
    if(clip&&done){clipUrl=URL.createObjectURL(draft.blob);card=memoryCard({type:mode,mediaUrl:clipUrl,frame:state.frame,presentation:snapshotPresentation(event,{type:mode,frame:state.frame}),frameOverlayUrl:event.frameOverlayUrl,name:state.name},{event});result.append(card.el);}
    const slots=mode==='strip'?captureSlots(draft,state.stripCount):[];
    const active=activeCaptureCell(slots,targetCell);
    grid=mode==='strip'?captureGrid(event,state.frame,state.stripCount,state.stripLayout):null;
    const place=c=>`left:${c.x*100}%;top:${c.y*100}%;width:${c.w*100}%;height:${c.h*100}%;transform:rotate(${c.angle}rad)`;
    liveCell.style.cssText=grid&&active>=0?place(grid.cells[active]):'';
    liveCell.hidden=(mode==='strip'&&active<0)||(mode==='photo'&&Boolean(last));
    if(grid)gridCells.replaceChildren(...grid.cells.map((cell,i)=>h('div',{class:'wk-capture-grid-cell'+(i===active?' active':''),style:place(cell),'data-cell':i},slots[i]&&i!==active?h('img',{src:slots[i].url,alt:''}):h('span',{},t('Gambar {i}',{i:i+1})))));else gridCells.replaceChildren();
    tray.replaceChildren(...slots.map((shot,i)=>h('span',{class:'wk-capture-shot'+(i===active?' active':''),'data-shot-id':shot?.id||'','aria-label':t('Gambar {i}',{i:i+1})},shot?h('img',{src:shot.url,alt:''}):String(i+1))));tray.hidden=mode!=='strip';fitGrid();

    stageLabel.textContent=`${mode==='strip'&&active>=0?t('Gambar {i} / {n}',{i:active+1,n:state.stripCount}):t(labels[mode])} · ${t(FRAME_NAMES[state.frame]||'Tiada')}`;
    timerPill.hidden=!state.timer;timerPill.lastChild.textContent=`${state.timer}s`;if(stage!=='recording')shutter.style.removeProperty('--p');
    clock.hidden=!['recording','encoding'].includes(stage);if(stage==='encoding')clock.textContent=t('Menyediakan klip…');
    const message=error|| (stage==='permission'?t(micNeeded?'Menyediakan kamera dan mikrofon…':'Menyediakan kamera…'):stage==='encoding'?t('Menyediakan klip…'):'');
    status.replaceChildren(...[message?h('p',{},message):null,error?button('Cuba lagi',()=>connect()):null].filter(Boolean));status.hidden=!message;
    const label=busy?(operations.current.kind==='countdown'?'Batal kira detik':operations.current.kind==='encoding'?'Menyediakan klip…':'Henti rakaman'):done?'Seterusnya':clip?'Mula rakam':'Ambil gambar';
    shutter.dataset.kind=busy?(operations.current.kind==='recording'?'stop':'busy'):done?'next':clip?'record':'photo';shutter.replaceChildren(h('i',{class:'wk-capture-core','aria-hidden':'true'}),h('span',{class:'wk-capture-shutter-label'},t(label)),...(done&&!busy?[icon('arrow')]:[]));shutter.setAttribute('aria-label',t(label));shutter.title=t(label);shutter.disabled=!allowed(mode)||(!ready&&!done)||stage==='permission'||stage==='encoding';
    gallery.disabled=clip;gallery.title=clip?t('Import video dari galeri belum tersedia.'):'';flip.disabled=busy;gallery.setAttribute('aria-describedby','capture-hint');
    hint.id='capture-hint';hint.textContent=!available(mode)?t('Mod ini tidak tersedia untuk majlis ini.'):!allowed(mode)?t('Muat naik ditutup atau had kiriman dicapai.'):clip?t(done?'Draf klip disimpan. Semak sebelum menghantar.':mode==='boomerang'?'Boomerang tanpa bunyi. Tekan untuk rakam sekitar 1.5 saat.':'Video memerlukan mikrofon. Import video dari galeri belum tersedia.'):t(done?'Draf disimpan. Semak sebelum menghantar.':mode==='photo'?'Ambil gambar. Pilih bingkai dahulu atau selepas mengambil gambar.':'Ambil gambar. Menukar bingkai tidak memadam draf.');
    const options=frames(mode),select=h('select',{'aria-label':t('Bingkai kenangan'),disabled:busy,onchange:e=>{state.frame=e.target.value;save();paint();}},options.map(id=>h('option',{value:id,selected:id===state.frame},t(FRAME_NAMES[id]))));
    const frameList=h('div',{class:'wk-capture-frames',role:'radiogroup','aria-label':t(mode==='strip'?'Kertas jalur':'Bingkai kenangan')},options.map(id=>h('button',{type:'button',class:'wk-capture-frame'+(id===state.frame?' on':''),role:'radio','aria-checked':String(id===state.frame),disabled:busy,'aria-label':t(FRAME_NAMES[id]),onclick:()=>{state.frame=id;save();paint();}},isStripFrame(id)?stripThumbnail(id,event,{count:mode==='photo'?1:null}):h('span',{class:'wk-capture-sw','data-frame':id,'aria-hidden':'true'}),h('span',{class:'wk-capture-fn'},h('strong',{},t(FRAME_NAMES[id])),h('small',{},t(FRAME_BLURBS[id]||''))))));
    panels.frame=h('section',{class:'wk-capture-panel'},h('h2',{},t(mode==='strip'?'Kertas jalur':'Bingkai kenangan')),frameList,h('p',{},t(mode==='photo'?'Gambar anda kekal jika bingkai ditukar.':'Hanya bingkai yang dibenarkan pasangan disenaraikan, mengikut susunan mereka. Gambar anda kekal jika bingkai ditukar.')));
    if(mode==='strip'){
      // Number of photos: a row of round buttons. Fewer photos than already taken opens the strip editor, as before.
      const setCount=n=>{if(n===state.stripCount)return;if(n<draft.shots.length){interrupt(()=>onEditStrip?.(n));return;}const model=stripModel(draft,maxStrip);model.count(n);state.stripCount=model.draft.stripCount;state.stripLayout=model.draft.stripLayout;state.photos=model.draft.photos;save();paint();};
      const count=h('div',{class:'wk-capture-counts',role:'radiogroup','aria-label':t('Bilangan gambar')},...Array.from({length:maxStrip},(_,i)=>h('button',{type:'button',role:'radio',class:'wk-capture-count-n','aria-checked':String(state.stripCount===i+1),'aria-label':t('{n} gambar',{n:i+1}),disabled:busy,onclick:()=>setCount(i+1)},String(i+1))));
      const chooseLayout=id=>{state.stripLayout=id;save();paint();};
      const currentLayout=layoutFor(state.stripCount,state.stripLayout).id;
      // Layouts: each card is a small strip in the chosen paper, cells numbered in shooting order, photos already taken shown in place.
      const layoutButtons=h('div',{class:'wk-capture-layouts',role:'radiogroup','aria-label':t('Susun atur')},...layoutsFor(state.stripCount).map(l=>{
        const g=captureGrid(event,state.frame,state.stripCount,l.id),on=g.layout===currentLayout;
        return h('button',{type:'button',role:'radio',class:'wk-capture-layout','aria-checked':String(on),'aria-pressed':String(on),disabled:busy,onclick:()=>chooseLayout(l.id)},
          h('span',{class:'wk-capture-layout-paper',style:stripVars(state.frame,event.theme),'aria-hidden':'true'},
            h('span',{class:'wk-capture-layout-icon',style:`aspect-ratio:${g.width/g.height}`},...g.cells.map((c,n)=>{const shot=draft.shots[n];return h('i',{style:place(c)+(shot?.url?`;background-image:url("${shot.url}")`:''),class:shot?.url?'has':''},shot?.url?'':String(n+1));}))),
          h('span',{class:'wk-capture-layout-name'},t(l.name)),on?h('span',{class:'wk-capture-layout-tick','aria-hidden':'true'},icon('check')):null);
      }));
      context.replaceChildren(h('h2',{},t('Susun atur jalur')),h('p',{class:'wk-capture-sublabel'},t('Bilangan gambar')),count,h('p',{class:'wk-capture-sublabel'},t('Susun atur')),layoutButtons,button('Sunting jalur',()=>interrupt(()=>onEditStrip?.()),'edit'));
      panels.layout=context;
    }else panels.layout=null;
    const timers=clip?[0,3,5]:[0,3,5,10];
    const timer=h('select',{'aria-label':t('Pemasa'),disabled:busy,onchange:e=>{state.timer=Number(e.target.value);save();paint();}},timers.map(n=>h('option',{value:n,selected:n===state.timer},n?`${n}s`:t('Tiada'))));
    state.group=false;
    panels.timer=h('section',{class:'wk-capture-panel'},h('h2',{},t('Pemasa')),h('label',{},t('Pemasa'),timer));
    const language=langSwitch(()=>interrupt(onLanguage));
    panels.more=h('section',{class:'wk-capture-panel'},h('h2',{},t('Lagi pilihan')),
      canName&&!clip?h('label',{},h('input',{type:'checkbox',checked:state.onPhoto,disabled:busy,onchange:e=>{state.onPhoto=e.target.checked;save();}}),t('Letak nama saya pada gambar')):null,
      soundSwitch({compact:false}),language,
      h('label',{},h('input',{type:'checkbox',checked:reducedMotion(),onchange:e=>setReducedMotion(e.target.checked)}),t('Kurangkan gerakan')),
      h('p',{},t('Draf disimpan dalam lawatan ini. Muat semula atau tutup halaman akan membuang draf yang belum dihantar.')),
      ...CAPTURE_MODES.filter(id=>available(id)).map(id=>h('div',{class:'wk-capture-draft'},h('span',{},t(labels[id])),hasDraft(session.drafts[id])?button(id===mode?'Buang draf':'Buka draf',()=>interrupt(()=>id===mode?discard():switchMode(id))):h('span',{},t('Tiada lagi')))),
      h('div',{class:'wk-capture-secondary'},button('Tulis ucapan',()=>interrupt(onWish),'pen'),button('Nota suara',()=>interrupt(onVoice),'mic'),onRecovery?button('Muat naik menunggu',()=>interrupt(onRecovery),'clock'):null),
      done&&clip?button('Main / Henti',()=>{if(card?.media?.paused)card.media.play().catch(()=>{});else card?.pause();}):null);
    panelButtons.forEach(control=>{control.hidden=(control.dataset.tool==='layout'&&mode!=='strip')||(control.dataset.tool==='frame'&&mode!=='photo'&&mode!=='strip'&&frames(mode).length<2);control.setAttribute('aria-expanded',String(Boolean(sheet&&sheetKey===control.dataset.tool)));});
    tools.replaceChildren(...Object.values(panels).filter(Boolean));
    if(sheet&&sheetBody){if(panels[sheetKey])sheetBody.replaceChildren(panels[sheetKey]);else closeTool();}
    if(lastFrame&&lastFrame!==`${mode}:${state.frame}`)kick(mat,'reframe');lastFrame=`${mode}:${state.frame}`;
    if(draft.shots.length>lastShots&&tray.lastElementChild)tray.lastElementChild.classList.add('fresh');lastShots=draft.shots.length;gallery.title=gallery.title||t('Muat naik gambar');flip.title=t('Tukar kamera');
    if (focusLabel && !focused.isConnected) [...(sheet?.el||root).querySelectorAll('[aria-label]')].find(el => el.tagName===focused.tagName&&el.getAttribute('aria-label') === focusLabel)?.focus({ preventScroll:true });
  }
  const refreshCapacity=async()=>{try{const value=await capacity?.();if(!disposed){limit=value;paint();}}catch{/* backend still enforces capacity */}};
  const capacityTimer=setInterval(refreshCapacity,10000);refreshCapacity();paint();connect();
  return {el:root, guard:()=>interrupt(()=>{}), dispose(){if(disposed)return;save();disposed=true;feedback.dispose();permission++;cancelReady();operations.cancel();dialog?.destroy();sheet?.destroy();countdownObserver.disconnect();resizeObserver?.disconnect();if(!resizeObserver)window.removeEventListener('resize',fitGrid);source.dispose();video.pause();video.srcObject=null;card?.dispose();if(clipUrl)URL.revokeObjectURL(clipUrl);clearInterval(capacityTimer);}};
}
