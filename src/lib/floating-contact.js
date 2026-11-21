import {h,icon} from './dom.js';
import {t} from './i18n.js';
import {uiDialog} from './ui.js';
import {contactLinks} from './contact-links.js';
import {POLICY_ROUTES} from './policy-routes.js';
/** Public-site help only; uses the shared modal lifecycle, no guest camera/send integration. */
export function floatingContact(){
 let disposed=false;
 const scope=new AbortController();
 const trigger=h('button',{type:'button',class:'wk-contact-launcher','aria-label':t('Hubungi Warkah'),'aria-haspopup':'dialog','aria-expanded':'false',title:t('Hubungi Warkah'),onclick:()=>{
  if(disposed)return;
  if(typeof dialog.el.showModal!=='function'){location.assign(POLICY_ROUTES.contact);return;}
  if(dialog.el.open){dialog.close();return;}
  dialog.open({returnFocus:trigger,initialFocus:dialog.el.querySelector('.wk-dialog-title')});dialog.el.scrollTop=0;trigger.setAttribute('aria-expanded','true');
 }},h('img',{src:'/brand/seal-w.webp',alt:'',width:64,height:64,draggable:'false'}));
 const dialog=uiDialog({title:t('Hubungi Warkah'),description:t('Ada soalan? Hubungi kami melalui WhatsApp atau e-mel.'),content:h('div',{class:'wk-contact-options'},...contactLinks({labels:true})),onClose:()=>trigger.setAttribute('aria-expanded','false')});
 const close=dialog.el.querySelector('.wk-dialog-head button');
 close.replaceChildren(icon('close'));close.classList.add('wk-contact-close');close.setAttribute('aria-label',t('Tutup'));close.title=t('Tutup');
 dialog.el.classList.add('wk-contact-dialog');dialog.el.id=`contact-${crypto.randomUUID()}`;trigger.setAttribute('aria-controls',dialog.el.id);
 dialog.el.addEventListener('click',e=>{if(e.target!==dialog.el)return;const r=dialog.el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
 const visibility=()=>{
  trigger.dataset.contactMotion=document.hidden?'paused':'running';
  if(document.hidden)for(const animation of dialog.el.getAnimations?.()||[])try{animation.finish();}catch{};
 };
 document.addEventListener('visibilitychange',visibility,{signal:scope.signal});visibility();
 return {el:trigger,dispose(){if(disposed)return;disposed=true;scope.abort();dialog.destroy();trigger.setAttribute('aria-expanded','false');}};
}
