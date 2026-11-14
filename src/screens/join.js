import { h,icon } from '../lib/dom.js';
import { findByCode } from '../lib/events.js';
import { t,langSwitch } from '../lib/i18n.js';
const draft={value:'',error:''};
export function join({go,rerender,mount}) {
 let alive=true,busy=false;mount?.(()=>{alive=false;});
 const input=h('input',{type:'text',id:'join-code',value:draft.value,placeholder:t('Kod pada kad QR'),autocapitalize:'characters',autocomplete:'off',spellcheck:'false','aria-describedby':'join-help'});
 const help=h('p',{id:'join-help',role:'status'}),button=h('button',{type:'submit',class:'wk-btn'},t('Teruskan'));
 const draw=()=>{help.textContent=t(draft.error||'Gunakan kod yang dicetak pada kad QR. Carian #hashtag hanya tersedia untuk sesetengah majlis lama.');input.setAttribute('aria-invalid',String(Boolean(draft.error)));help.setAttribute('role',draft.error?'alert':'status');};
 input.addEventListener('input',()=>{draft.value=input.value;draft.error='';draw();});
 const form=h('form',{onsubmit:async e=>{
  e.preventDefault();if(busy||!input.value.trim())return;busy=true;button.disabled=true;button.textContent=t('Menyemak kod…');
  try{const event=await findByCode(input.value);if(!alive)return;if(event){draft.error='';go(`/${event.slug}`);}else{draft.error='Kod ini tidak dijumpai. Semak ejaan pada helaian QR.';draw();}}
  finally{busy=false;if(alive){button.disabled=false;button.textContent=t('Teruskan');}}
 }},h('label',{for:'join-code'},t('Kod majlis')),input,help,button);
 draw();return h('main',{class:'wk-ui wk-guest-entry'},h('header',{class:'wk-entry-header'},h('span',{class:'wk-guest-wordmark'},'warkah'),langSwitch(rerender)),h('section',{},h('h1',{tabindex:'-1'},t('Sertai kemeriahan majlis')),h('p',{},t('Masukkan kod majlis yang tertera pada helaian QR.')),form,h('p',{},t('Ada kod QR? Imbas dengan kamera telefon anda.'))));
}
