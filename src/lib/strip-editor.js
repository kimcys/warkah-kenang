import {h,icon} from './dom.js';
import {t,langSwitch} from './i18n.js';
import {uiDialog} from './ui.js';
import {stripModel} from './strip-draft.js';
import {stripRenderer} from './strip-renderer.js';
import {layoutsFor} from './strip-layouts.js';
import {FRAME_NAMES,framesFor,isStripFrame} from './frame-list.js';
import {looks,shrink} from './frames.js';
export function stripEditor({draft,event,max=6,consent,onChange,onBack,onRetake,onSend,onLanguage,onReview,failure,initialCount,canLook=true,canName=true}){
 const model=stripModel(draft,max),root=h('section',{class:'wk-ui wk-strip-editor','data-event-theme':''});
 let disposed=false,review=false,renderState='preparing',finalBlob=null,dialog=null,fileRevision=0,selectedCell=0,reading=false;
 const cleanups=new Set();
 const button=(label,action,props={})=>h('button',{type:'button',class:'wk-btn',onclick:action,...props},t(label));
 const canvasHost=h('div',{class:'wk-strip-canvas',role:'img','aria-label':t('Pratonton jalur')});
 const status=h('p',{role:'status',class:'wk-strip-status'}),progress=h('p',{class:'wk-strip-progress'}),captionPreview=h('p',{class:'wk-strip-caption'});
 const photoList=h('div',{class:'wk-strip-photos',role:'group','aria-label':t('Gambar anda')}),cellActions=h('div',{class:'wk-strip-cell-actions'}),aside=h('section',{class:'wk-strip-aside'}),controls=h('div',{class:'wk-strip-settings'});
 const send=button('Hantar',()=>{if(renderState==='ready'&&finalBlob&&model.complete&&draft.name.trim()&&consent.ok()){consent.commit();onSend(finalBlob,consent.record());}},{disabled:true});
 const next=button('Semak kenangan',()=>{review=true;paint();request();});
 const name=h('input',{type:'text',maxlength:60,autocomplete:'name',value:draft.name||''});
 const caption=h('textarea',{maxlength:400,rows:3},draft.message||'');
 name.addEventListener('input',()=>{draft.name=name.value;changed(false);if(draft.onPhoto)request();});
 caption.addEventListener('input',()=>{draft.message=caption.value;changed(false);});
 consent.box?.addEventListener('change',check);
 const fields=h('div',{class:'wk-strip-fields'},h('label',{},t('Nama'),name),h('label',{},t('Kapsyen gambar (pilihan)'),caption,h('small',{},t('Kapsyen ini dipaparkan bersama gambar anda di dinding kenangan.'))));
 const editTools=h('div',{class:'wk-strip-edit-tools'},controls,h('h2',{},t('Gambar anda')),photoList,cellActions,aside);
 const actions=h('div',{class:'wk-strip-actions'},next,consent.top,send,consent.line);
 const heading=h('h1',{},t('Sunting jalur'));
 root.append(h('header',{class:'wk-strip-header'},button('Kembali',()=>{if(review){review=false;paint();request();}else onBack();}),heading,langSwitch(onLanguage)),h('div',{class:'wk-strip-columns'},h('div',{class:'wk-strip-preview'},canvasHost,progress,captionPreview,status),h('div',{class:'wk-strip-tools'},editTools,fields,failure?.node||null,actions)));
 if(failure?.primary)actions.append(button(failure.primary.label,failure.primary.run));
 if(failure?.secondary)actions.append(button(failure.secondary.label,failure.secondary.run));
 const renderer=stripRenderer({onPreview:canvas=>{if(!disposed)canvasHost.replaceChildren(canvas);},onState:result=>{if(disposed)return;renderState=result.state;finalBlob=result.blob;if(result.state==='ready'&&review&&onReview){onReview(result.blob);return;}status.textContent=t(reading?'Membaca gambar…':result.state==='preparing'?'Menyediakan jalur…':result.state==='failed'?'Jalur belum dapat disediakan. Draf anda masih disimpan. Cuba lagi.':result.state==='ready'?'Jalur sedia untuk dihantar.':'Pratonton sahaja. Fail akhir disediakan semasa semakan.');check();}});
 const retry=button('Cuba lagi',()=>request());status.after(retry);
 function sync(){model.sync();onChange(draft);}
 function changed(render=true){sync();captionPreview.textContent=draft.message||'';captionPreview.hidden=!draft.message?.trim();check();if(render)request();}
 function request(){if(disposed)return;renderer.request({shots:[...model.edit.slots],event,frame:draft.frame,look:draft.look,layout:draft.stripLayout,from:draft.onPhoto?draft.name.trim():'',final:review&&model.complete});}
 function check(){next.disabled=reading||!model.complete||!draft.name?.trim()||renderState==='failed';next.hidden=review;send.hidden=!review;send.disabled=reading||!review||renderState!=='ready'||!finalBlob||!model.complete||!draft.name?.trim()||!consent.ok();retry.hidden=renderState!=='failed';}
 function mutate(fn){fn();sync();paint();request();}
 function showDialog(title,content,actions,onClose){if(dialog)return;dialog=uiDialog({title:t(title),content,actions,alert:true,onClose:reason=>{const old=dialog;dialog=null;old?.el.remove();onClose?.(reason);}});dialog.open({initialFocus:actions[0]});}
 function count(n){
  if(n===draft.stripCount)return;
  const filled=model.edit.slots.filter(Boolean);
  if(n>=filled.length){mutate(()=>model.count(n));return;}
  const chosen=new Set(filled.slice(0,n).map(s=>s.id));
  const cancel=button('Batal',()=>dialog.close('cancel'));
  const confirm=button('Simpan gambar dipilih',()=>{if(chosen.size===n){dialog.close('confirm');mutate(()=>model.count(n,[...chosen]));}});
  const body=h('div',{},h('p',{},t('Pilih {n} gambar untuk kekal. Yang lain diketepikan dan tidak dihantar.',{n})),filled.map((shot,i)=>h('label',{class:'wk-strip-choice'},h('input',{type:'checkbox',checked:chosen.has(shot.id),onchange:e=>{if(e.target.checked)chosen.add(shot.id);else chosen.delete(shot.id);confirm.disabled=chosen.size!==n;}}),h('img',{src:shot.url,alt:''}),t('Gambar {i}',{i:i+1}))));
  showDialog('Pilih gambar yang dikekalkan',body,[cancel,confirm],()=>paint());
 }
 async function replace(index){
  const token=++fileRevision,old=model.edit.slots[index]?.id;
  const input=h('input',{type:'file',accept:'image/*',hidden:true});
  const cleanup=()=>{clearTimeout(timer);input.remove();cleanups.delete(cleanup);};const timer=setTimeout(cleanup,60000);cleanups.add(cleanup);
  input.addEventListener('cancel',cleanup,{once:true});
  input.addEventListener('change',async()=>{
    const file=input.files?.[0];cleanup();if(!file)return;
    const url=URL.createObjectURL(file);reading=true;status.textContent=t('Membaca gambar…');check();
    try{const resized=await shrink(url);if(disposed||token!==fileRevision)return;const target=old?model.edit.slots.findIndex(s=>s?.id===old):index;if(target<0||(!old&&model.edit.slots[index]))throw new Error('cell_changed');mutate(()=>model.replace(target,resized.url));}
    catch{if(!disposed&&token===fileRevision){status.textContent=t('Gambar tidak dapat dibaca. Draf asal dikekalkan.');}}
    finally{URL.revokeObjectURL(url);if(!disposed&&token===fileRevision){reading=false;check();}}
  });document.body.append(input);input.click();
 }
 function paint(){
  if(disposed)return;const focused=document.activeElement,key=root.contains(focused)?focused.getAttribute('data-focus'):null;
  heading.textContent=t(review?'Semak kenangan':'Sunting jalur');editTools.hidden=review;
  const field=(label,select)=>h('label',{},t(label),select);
  const select=(label,value,options,change)=>h('select',{'aria-label':t(label),'data-focus':label,onchange:e=>change(e.target.value)},options.map(([id,text])=>h('option',{value:id,selected:String(id)===String(value)},text)));
  const paperIds=framesFor(event).filter(isStripFrame);
  controls.replaceChildren(...[field('Bilangan gambar',select('Bilangan gambar',draft.stripCount,Array.from({length:max},(_,i)=>[i+1,String(i+1)]),value=>count(Number(value)))),
   field('Susun atur',select('Susun atur',draft.stripLayout,layoutsFor(draft.stripCount).map(l=>[l.id,`${l.id} · ${t(l.name)}`]),value=>mutate(()=>model.set('stripLayout',value)))),
   field('Kertas jalur',select('Kertas jalur',draft.frame,paperIds.map(id=>[id,t(FRAME_NAMES[id])]),value=>mutate(()=>model.set('frame',value)))),
   canLook?field('Rupa',select('Rupa',draft.look||'none',looks(),value=>mutate(()=>model.set('look',value)))):null,
   canName?h('label',{class:'wk-strip-check'},h('input',{type:'checkbox',checked:draft.onPhoto,'data-focus':'onPhoto',onchange:e=>mutate(()=>model.set('onPhoto',e.target.checked))}),t('Letak nama saya pada gambar')):null,
   button('Buat asal',()=>{fileRevision++;reading=false;mutate(()=>model.undo());},{disabled:!model.edit.history.length,'data-focus':'undo'})].filter(Boolean));
  selectedCell=Math.min(selectedCell,model.edit.slots.length-1);
  photoList.replaceChildren(...model.edit.slots.map((shot,index)=>h('button',{type:'button','data-cell':index,'data-shot-id':shot?.id||'',class:'wk-strip-cell','aria-label':t('Pilih gambar {i}',{i:index+1}),'aria-pressed':String(selectedCell===index),'data-focus':`cell-${index}`,onclick:()=>{selectedCell=index;paint();}},shot?h('img',{src:shot.url,alt:''}):h('span',{},'+'),h('strong',{},t('Gambar {i}',{i:index+1})))));
  const index=selectedCell,shot=model.edit.slots[index];
  cellActions.replaceChildren(...[
    button('Ambil semula',()=>{sync();onRetake(index);},{'aria-label':t('Ambil gambar {i}',{i:index+1})}),
    button('Ganti dari galeri',()=>replace(index),{'aria-label':t('Ganti gambar {i}',{i:index+1})}),
    button('Lebih awal',()=>mutate(()=>{model.move(index,-1);selectedCell=index-1;}),{disabled:index===0,'data-focus':'earlier','aria-label':t('Alih gambar {i} lebih awal',{i:index+1})}),
    button('Lebih kemudian',()=>mutate(()=>{model.move(index,1);selectedCell=index+1;}),{disabled:index===model.edit.slots.length-1,'data-focus':'later','aria-label':t('Alih gambar {i} lebih kemudian',{i:index+1})}),
    shot?button('Ketepikan',()=>mutate(()=>model.remove(index)),{'aria-label':t('Ketepikan gambar {i}',{i:index+1})}):null].filter(Boolean));
  aside.hidden=!model.edit.aside.length;
  aside.replaceChildren(h('h2',{},t('Diketepikan · tidak dihantar')), ...model.edit.aside.map(shot=>h('article',{'data-aside-id':shot.id},h('img',{src:shot.url,alt:t('Gambar diketepikan')}),button('Letak semula',()=>mutate(()=>model.putBack(shot.id)),{disabled:!model.edit.slots.includes(null)&&model.edit.slots.length>=max}),button('Buang daripada draf',()=>mutate(()=>model.removeAside(shot.id))))));
  progress.textContent=t('{done} daripada {n} gambar · satu jalur ialah satu kenangan',{done:model.edit.slots.filter(Boolean).length,n:draft.stripCount});
  if(key&&!focused.isConnected)[...root.querySelectorAll('[data-focus]')].find(el=>el.getAttribute('data-focus')===key)?.focus({preventScroll:true});
  changed(false);
 }
 paint();request();if(initialCount)queueMicrotask(()=>{if(!disposed)count(initialCount);});
 return {el:root,dispose(){disposed=true;fileRevision++;renderer.dispose();dialog?.destroy();cleanups.forEach(fn=>fn());sync();}};
}
