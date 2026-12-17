import { reducedMotion } from '../lib/motion.js';
import { h, icon } from '../lib/dom.js';
import { getLang, t } from '../lib/i18n.js';
import { LEGAL, LEGAL_UPDATED_LABEL } from '../lib/legal-content.js';
import { POLICY_ROUTES } from '../lib/policy-routes.js';
import { socialLinks } from '../lib/social-links.js';
import BUSINESS from '../../shared/business.json';
import { setPageMeta } from '../lib/site.js';
import { siteFooter, siteHeader } from './marketing.js';

// Four public policies share the existing BM/EN header, paper layout and footer.
export function policyPage(ctx,kind){
 const lang=getLang()==='en'?'en':'ms',doc=LEGAL[kind][lang];
 setPageMeta(`${doc.title}: Warkah Kenang`,doc.intro.slice(0,160));
 const labels={privacy:t('Notis Privasi'),terms:t('Terma & Syarat'),refund:t('Polisi Bayaran Balik'),contact:t('Hubungi kami')};
 const icons=['user','photo','check','eye','share','link','clock','lock','edit','heart','undo'];
 const header=siteHeader(ctx,kind);
 const toc=h('nav',{class:'legal-toc','aria-label':t('Kandungan')},h('ol',{},doc.sections.filter(s=>s.h).map((s,i)=>h('li',{},h('a',{href:`#${s.id}`,onclick:e=>{e.preventDefault();document.getElementById(s.id)?.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'});}},icon(icons[i%icons.length]),h('span',{},s.h))))));
 const actions=kind==='contact'?h('div',{class:'legal-contact-actions'},
  h('a',{class:'mk-button',href:`https://wa.me/${BUSINESS.whatsapp}`,target:'_blank',rel:'noopener noreferrer'},icon('whatsapp'),`WhatsApp ${BUSINESS.phoneLabel}`),
  h('a',{class:'mk-text-action',href:`mailto:${BUSINESS.email}`},BUSINESS.email),socialLinks()):null;
 const sections=doc.sections.map((s,i)=>h('section',{id:s.id},
  s.h?h('h2',{},icon(icons[i%icons.length]),s.h):null,
  ...(s.p||[]).map(text=>h('p',{},text)),s.ul?h('ul',{},s.ul.map(item=>h('li',{},item))):null));
 const open=href=>e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();ctx.go(href);};
 // Notis Privasi | Terma & Syarat | Polisi Bayaran Balik: the three policies, one tab each, the open one in black (as on Warkah Kad)
 const tabs=h('nav',{class:'legal-tabs','aria-label':t('Polisi Warkah')},['privacy','terms','refund'].map(key=>h('a',{href:POLICY_ROUTES[key],'aria-current':key===kind?'page':null,onclick:open(POLICY_ROUTES[key])},labels[key])));
 const article=h('article',{class:'legal-paper'},h('img',{class:'legal-seal',src:'/brand/seal.webp',alt:'',width:72,height:72}),
  h('h1',{},doc.title),h('p',{class:'legal-date'},`${t('Dikemas kini')}: ${LEGAL_UPDATED_LABEL[lang]}`),tabs,h('p',{class:'legal-intro'},doc.intro),actions,toc,...sections);
 const footer=siteFooter(ctx);
 const page=h('div',{class:'site-page wk-market wk-ui wk-clean'},header,h('main',{class:'site-sec legal'},h('div',{class:'site-wrap legal-wrap'},article)),footer);
 page.cleanup=()=>{header.cleanup?.();footer.cleanup?.();};return page;
}
export const privacyPage=ctx=>policyPage(ctx,'privacy');
export const termsPage=ctx=>policyPage(ctx,'terms');
