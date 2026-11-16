import { displayNames } from "./names.js";
import {h,icon} from './dom.js';
import {flowFeedback} from './flow-feedback.js';
import {t,langSwitch} from './i18n.js';
import {memoryCard} from './memory-card.js';
import {snapshotPresentation} from './memory-presentation.js';
import {FRAME_NAMES} from './frame-list.js';
/** Review only: fields remain in the caller's draft. Sending and publication are outside this component. */
export function memoryReview({memory,blob,event,consent,canPrivate=false,frames=[],tones=[],onChange,onSend,onBack,onRetake,onLanguage,prepare,milestones=new Set(),draftId,readyIntent=false}){
 const value={...memory};let disposed=false,card=null,url='',revision=0,timer,busy=false,failed=false;
 const root=h('section',{class:'wk-ui wk-memory-review-page','data-event-theme':''}),preview=h('div',{class:'wk-review-preview'}),status=h('p',{role:'status'}),reason=h('p',{class:'wk-review-reason',id:'review-reason',role:'status'});
 const feedback=flowFeedback(root,{ledger:milestones});let intent=readyIntent;root.dataset.readySeen=String(milestones.has('seal:'+draftId));
 const button=(label,action)=>h('button',{type:'button',class:'wk-btn',onclick:action},t(label));
 const send=button(memory.type==='message'?'Hantar ucapan':'Hantar',()=>{if(!send.disabled)onSend(value,blob);});
 const name=h('input',{type:'text',maxlength:60,autocomplete:'name',value:value.name||''});
 const message=h('textarea',{maxlength:400,rows:4},value.message||'');
 const captions=h('textarea',{maxlength:600,rows:3},value.captions||'');
 const counter=h('small',{},`${message.value.length} / 400`),subtitleCounter=h('small',{},`${captions.value.length} / 600`);
 const photo=['photo','strip'].includes(value.type),subtitles=['voice','video','boomerang'].includes(value.type);
 const fields=h('div',{class:'wk-review-fields'},h('label',{},t('Nama'),name),h('label',{},t(value.type==='message'?'Ucapan':photo?'Kapsyen gambar (pilihan)':'Pesanan ringkas'),message,counter),subtitles?h('label',{},t(value.type==='voice'?'Transkrip (teks anggaran)':'Sari kata (boleh diedit)'),captions,subtitleCounter):null);
 function sync(){onChange({...value});card?.update(value);counter.textContent=`${message.value.length} / 400`;subtitleCounter.textContent=`${captions.value.length} / 600`;check();}
 function check(){const why=busy?t('Menyediakan gambar…'):failed?t('Gambar tidak dapat disediakan. Cuba lagi.'):(value.type!=='message'&&!blob?.size)?t('Media belum tersedia.'):(value.private&&!canPrivate)?t('Kiriman peribadi tidak tersedia untuk majlis ini.'):!value.name?.trim()?t('Masukkan nama anda untuk menghantar.'):(value.type==='message'&&!value.message?.trim())?t('Tulis ucapan anda untuk menghantar.'):!consent.ok()?t('Tandakan persetujuan untuk menghantar.'):'';const now=!why;root.dataset.sealed=String(now);readyLabel.hidden=!now;if(now&&intent){feedback.seal(draftId,seal,seal.querySelector('i'),preview);root.dataset.readySeen=String(milestones.has('seal:'+draftId));intent=false;}reason.textContent=why;reason.hidden=!why;if(why)send.setAttribute('aria-describedby','review-reason');else send.removeAttribute('aria-describedby');send.disabled=busy||failed||(value.type!=='message'&&!blob?.size)||(value.private&&!canPrivate)||!value.name?.trim()||(value.type==='message'&&!value.message?.trim())||!consent.ok();root.setAttribute('aria-busy',String(busy));retry.hidden=!failed;}
 function draw(){card?.dispose();if(url)URL.revokeObjectURL(url);url=blob?URL.createObjectURL(blob):'';const current=snapshotPresentation(event,{type:value.type,frame:value.frame});const overlay=value.presentation?.overlayVersion===current.overlayVersion?event.frameOverlayUrl:value.frameOverlayUrl;card=memoryCard({...value,mediaUrl:url,frameOverlayUrl:overlay},{event});preview.replaceChildren(card.el);}
 async function regenerate(){
  clearTimeout(timer);const token=++revision;if(!prepare)return;feedback.settle();busy=true;failed=false;status.textContent=t('Menyediakan gambar…');check();
  timer=setTimeout(async()=>{try{const next=await prepare({...value});if(disposed||token!==revision)return;if(!next?.size)throw new Error('empty');blob=next;draw();status.textContent='';}catch{if(disposed||token!==revision)return;failed=true;status.textContent=t('Gambar tidak dapat disediakan. Pilih bingkai sekali lagi atau gunakan gambar lain.');}finally{if(!disposed&&token===revision){busy=false;check();}}},250);
 }
 name.addEventListener('input',()=>{value.name=name.value;intent=true;regenerate();sync();});
 message.addEventListener('input',()=>{value.message=message.value;intent=true;sync();});captions.addEventListener('input',()=>{value.captions=captions.value;intent=true;sync();});
 const picker=frames.length||tones.length?h('label',{},t(frames.length?'Bingkai kenangan':'Kertas ucapan'),h('select',{'aria-label':t(frames.length?'Bingkai kenangan':'Kertas ucapan'),onchange:e=>{intent=true;value.frame=e.target.value;if(frames.length)value.presentation=snapshotPresentation(event,{type:value.type,frame:value.frame});sync();draw();}},(frames.length?frames.map(id=>[id,t(FRAME_NAMES[id])]):tones).map(([id,label])=>h('option',{value:id,selected:id===value.frame},label)))):null;
 const privacy=canPrivate?h('label',{class:'wk-review-check'},h('input',{type:'checkbox',checked:value.private,'aria-label':t('Untuk pengantin sahaja'),onchange:e=>{intent=true;value.private=e.target.checked;consent.visibility?.(value.private);sync();}}),h('span',{},t('Untuk pengantin sahaja'),h('small',{},t('Kiriman peribadi tidak dipaparkan kepada tetamu lain.')))):null;
 if(['voice','video'].includes(value.type)&&!canPrivate)fields.append(h('p',{},t('Kiriman peribadi tidak tersedia untuk majlis lama ini. Kiriman awam mengikut tetapan kelulusan majlis.')));
 consent.visibility?.(Boolean(value.private),false);const consentChanged=()=>{intent=true;check();};consent.box?.addEventListener('change',consentChanged);
 const seal=h('span',{class:'wk-review-seal','aria-hidden':'true'},h('img',{src:'/brand/seal-w.webp',alt:'',width:84,height:84}),h('i',{}));send.prepend(icon('envelope'));send.classList.add('wk-review-send');const readyLabel=h('p',{class:'wk-review-ready',role:'status',hidden:true},t('Sedia untuk dihantar'));
 root.append(h('header',{class:'wk-review-header'},button('Kembali',onBack),h('div',{},h('p',{},`${displayNames(event.couple.first, event.couple.second)} · ${event.name||''}`),h('h1',{},t('Semak kenangan'))),langSwitch(onLanguage)),h('div',{class:'wk-review-columns'},h('div',{class:'wk-review-desk'},preview,seal,readyLabel),h('div',{class:'wk-review-tools'},fields,picker,privacy,status,button('Cuba lagi',regenerate),consent.top,send,reason,consent.line,onRetake?button(photo?'Ubah gambar':'Rakam semula',onRetake):null)));
 const retry=status.nextElementSibling;retry.hidden=true;
 // Error retry stays separate from Send; preparing is not a receipt.
 draw();sync();
 return {el:root,get blob(){return blob;},dispose(){disposed=true;feedback.dispose();revision++;clearTimeout(timer);consent.box?.removeEventListener('change',consentChanged);card?.dispose();if(url)URL.revokeObjectURL(url);}};
}
