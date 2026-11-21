import {h,icon} from './dom.js';
import {t} from './i18n.js';
import {qrDataUrl} from './qr.js';
import {marketingMotion} from './marketing-motion.js';
import {QR_PLACEMENTS,placementOf} from './qr-placement-data.js';
import tableSmall from '../assets/qr-placement-boards/table-720.webp';
import tableLarge from '../assets/qr-placement-boards/table-1440.webp';
import welcomeSmall from '../assets/qr-placement-boards/welcome-720.webp';
import welcomeLarge from '../assets/qr-placement-boards/welcome-1440.webp';
import memorySmall from '../assets/qr-placement-boards/memory-720.webp';
import memoryLarge from '../assets/qr-placement-boards/memory-1440.webp';
import entranceSmall from '../assets/qr-placement-boards/entrance-720.webp';
import entranceLarge from '../assets/qr-placement-boards/entrance-1440.webp';

const assets={table:[tableSmall,tableLarge],welcome:[welcomeSmall,welcomeLarge],memory:[memorySmall,memoryLarge],entrance:[entranceSmall,entranceLarge]};
// Session presentation only. Language remounts and A+ changes do not reset the chosen scene.
let selected='table';

export function qrPlacementShowcase({go,heading}) {
 let disposed=false,generation=0,qrSrc='',dialog=null;
 const motion=marketingMotion(),url=`${location.origin}/demo?event=suit-dress&welcome`;
 const scene=h('div',{class:'mk-qr-scene',id:'qr','aria-busy':'true'});
 const art=h('div',{class:'mk-qr-scene-art'}),fallback=h('p',{class:'mk-qr-scene-fallback',hidden:true},t('Ilustrasi belum tersedia. Anda masih boleh membuka kod QR demo.'));
 const code=h('img',{class:'mk-qr-print-code',alt:'',width:512,height:512,hidden:true});
 const print=h('div',{class:'mk-qr-print','aria-hidden':'true'},h('div',{class:'mk-qr-print-inner'},h('span',{class:'mk-qr-print-brand'},'WARKAH KENANG'),h('span',{class:'mk-qr-print-title'},t('Kenangan kita, bersama.')),h('strong',{},'Aiman & Alyana'),h('span',{class:'mk-qr-print-rule'}),h('span',{class:'mk-qr-print-code-wrap'},code),h('span',{class:'mk-qr-print-instruction'},t('Imbas. Kongsi. Kenang.')),h('span',{class:'mk-qr-print-foot'},t('Tanpa aplikasi'))));
 const sceneStatus=h('span',{class:'mk-qr-scene-status',role:'status'},t('Menyediakan ilustrasi…'));
 const sceneTitle=h('h3',{}),material=h('p',{}),size=h('span',{class:'mk-qr-size'}),description=h('p',{class:'mk-qr-description'});
 const panel=h('div',{class:'mk-qr-panel',role:'tabpanel',id:'qr-placement-panel',tabindex:'0'},scene,h('div',{class:'mk-qr-scene-caption'},h('div',{},sceneTitle,material),size),description);
 scene.append(art,fallback,sceneStatus);
 const qrStatus=h('p',{class:'mk-qr-status',role:'status'},t('Menyediakan kod QR…'));
 const showQr=h('button',{type:'button',class:'mk-qr-show',disabled:true,onclick:openQr},icon('qr'),t('Lihat kod QR demo'));
 const tabs=QR_PLACEMENTS.map((p,i)=>h('button',{type:'button',class:'mk-qr-placement',role:'tab',id:`qr-placement-${p.id}`,'aria-controls':'qr-placement-panel',onclick:()=>select(p.id),onkeydown:e=>{
  const next=['ArrowRight','ArrowDown'].includes(e.key)?(i+1)%4:['ArrowLeft','ArrowUp'].includes(e.key)?(i+3)%4:e.key==='Home'?0:e.key==='End'?3:null;
  if(next!==null){e.preventDefault();select(QR_PLACEMENTS[next].id);tabs[next].focus();}
 }},h('span',{class:'mk-qr-placement-number','aria-hidden':'true'},String(i+1).padStart(2,'0')),h('span',{class:'mk-qr-placement-copy'},h('strong',{},t(p.label)),h('small',{},`${p.size} · ${t(p.material)}`)),h('span',{class:'mk-qr-placement-arrow','aria-hidden':'true'},'→')));
 const tablist=h('div',{class:'mk-qr-placements',role:'tablist','aria-label':t('Tempat paparan kod QR')},tabs);
 const narrow=matchMedia('(max-width:780px)'),orient=()=>tablist.setAttribute('aria-orientation',narrow.matches?'horizontal':'vertical');orient();narrow.addEventListener('change',orient);
 const benefits=[['check','Semak sebelum dipaparkan','Pilih kelulusan automatik atau semak dahulu. Tetapan majlis menentukan apa yang tetamu boleh lihat.'],['qr','Satu QR, banyak tempat','Reka dalam papan pemuka, kemudian cetak pada saiz yang sesuai.'],['download','Muat turun kenangan','Simpan gambar asal dan kenangan sebelum tempoh akses berakhir.']];
 const el=h('section',{class:'wk-ui mk-section mk-benefits mk-qr-showcase dwrap',id:'setup','data-sec':'setup'},heading,
  h('div',{class:'mk-qr-intro'},h('p',{class:'mk-qr-kicker'},t('Satu QR. Di mana tetamu berkumpul.')),h('p',{},t('Dari kad kecil di meja hingga papan di pintu masuk. Pilih cara yang serasi dengan majlis anda.'))),
  h('div',{class:'mk-qr-explorer'},h('div',{class:'mk-qr-choices'},h('p',{class:'mk-qr-choice-label'},t('Pilih tempat paparan')),tablist,h('p',{class:'mk-qr-print-note'},t('Cetak rekaannya. Pilih pemegang atau papan anda sendiri.'))),panel),
  h('div',{class:'mk-qr-action-row'},h('p',{class:'mk-qr-disclosure'},t('Ilustrasi paparan dijana AI. Contoh gaya, bukan gambar majlis pelanggan.')),h('div',{class:'mk-qr-actions'},showQr,h('a',{class:'mk-text-action',href:url,target:'_blank',rel:'noopener'},t('Buka demo yang sama'),' ↗'))),qrStatus,
  h('div',{class:'mk-qr-host-benefits'},benefits.map(([ico,title,text])=>h('article',{},icon(ico),h('div',{},h('h3',{},t(title)),h('p',{},t(text)))))),
  h('div',{class:'mk-qr-host-footer'},h('p',{},t('Demo sahaja · disimpan pada peranti anda.')),h('a',{class:'mk-button primary',href:'/app',onclick:e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();go('/app');}},t('Cipta majlis percuma'),' →')));

 function openQr(){
  if(disposed||!qrSrc||dialog)return;
  const opener=document.activeElement,view=h('dialog',{class:'wk-ui mk-qr-dialog','aria-labelledby':'mk-qr-dialog-title'});
  if(typeof view.showModal!=='function'){window.open(url,'_blank','noopener');return;}
  const close=()=>view.close(),dismiss=h('button',{class:'mk-qr-dialog-close',type:'button',onclick:close},icon('close'),t('Tutup'));
  view.append(dismiss,h('p',{class:'mk-eyebrow'},t('Imbas untuk cuba')),h('h2',{id:'mk-qr-dialog-title'},'Aiman & Alyana'),h('img',{class:'mk-qr-dialog-code',src:qrSrc,alt:t('Kod QR untuk demo Suit + Dress'),width:512,height:512}),h('a',{class:'mk-button primary',href:url,target:'_blank',rel:'noopener'},t('Buka demo yang sama'),' ↗'),h('p',{},t('Demo sahaja · disimpan pada peranti anda.')));
  view.addEventListener('click',e=>{if(e.target===view){const r=view.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
  const overflow=document.body.style.overflow;
  view.addEventListener('close',()=>{if(dialog===view)dialog=null;document.body.style.overflow=overflow;view.remove();if(!disposed)opener?.focus?.({preventScroll:true});},{once:true});
  dialog=view;document.body.append(view);document.body.style.overflow='hidden';view.showModal();dismiss.focus();
 }
 function select(id){
  const choice=placementOf(id),token=++generation;selected=choice.id;el.dataset.placement=choice.id;
  tabs.forEach((tab,i)=>{const on=QR_PLACEMENTS[i].id===choice.id;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;});
  panel.setAttribute('aria-labelledby',`qr-placement-${choice.id}`);sceneTitle.textContent=t(choice.label);material.textContent=t(choice.material);size.textContent=`${choice.size} · ${choice.width} × ${choice.height} mm`;description.textContent=t(choice.description);
  scene.setAttribute('aria-busy','true');sceneStatus.hidden=false;sceneStatus.textContent=t('Menyediakan ilustrasi…');fallback.hidden=true;
  const img=new Image(1440,960),[small,large]=assets[choice.id];img.alt=t(choice.alt);img.decoding='async';img.sizes='(max-width:780px) calc(100vw - 40px), (max-width:1200px) 60vw, 760px';img.srcset=`${small} 720w, ${large} 1440w`;img.src=large;
  img.decode().then(()=>{
   if(disposed||token!==generation)return;
   const [left,top,width,height]=choice.registration;
   for(const [name,value]of Object.entries({left,top,width,height}))print.style.setProperty(`--qr-print-${name}`,`${value}%`);
   art.replaceChildren(img,print);art.hidden=false;scene.dataset.ready='true';const bounds=scene.getBoundingClientRect();if(bounds.top<innerHeight&&bounds.bottom>0)motion.change(art,{keyframes:[{opacity:.55},{opacity:1}],duration:240});
  }).catch(()=>{if(disposed||token!==generation)return;art.hidden=true;fallback.hidden=false;scene.dataset.ready='false';})
   .finally(()=>{if(disposed||token!==generation)return;scene.setAttribute('aria-busy','false');sceneStatus.hidden=true;});
 }
 qrDataUrl(url,{size:512,dark:'#000000',level:'Q'}).then(src=>{if(disposed)return;qrSrc=src;code.src=src;code.hidden=false;showQr.disabled=false;qrStatus.hidden=true;}).catch(()=>{if(!disposed)qrStatus.textContent=t('Buka pautan demo jika kod QR belum tersedia.');});
 select(selected);
 return{el,cleanup(){disposed=true;generation++;motion.dispose();narrow.removeEventListener('change',orient);dialog?.close();}};
}
