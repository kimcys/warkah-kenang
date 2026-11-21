import {h} from './dom.js';
import {t} from './i18n.js';
import BUSINESS from '../../shared/business.json';
import email from '../assets/contact/email.svg?raw';
import whatsapp from '../assets/contact/whatsapp.svg?raw';
const art={email,whatsapp};
const contactIcon=kind=>h('span',{class:'wk-contact-icon','aria-hidden':'true',html:art[kind]});
/** Native mail/chat links only: no message is sent until the user chooses to send it. */
export function contactLinks({labels=false}={}){
 const item=(kind,channel,value,href)=>h('a',{class:'wk-contact-link',href,'aria-label':`${channel}: ${value}`,...(kind==='whatsapp'?{target:'_blank',rel:'noopener noreferrer'}:{})},
  contactIcon(kind),h('span',{class:'wk-contact-value'},labels?h('span',{class:'wk-contact-channel'},channel):null,h('span',{},value)));
 return [item('whatsapp','WhatsApp',BUSINESS.phoneLabel,`https://wa.me/${BUSINESS.whatsapp}`),item('email',t('E-mel Warkah'),BUSINESS.email,`mailto:${BUSINESS.email}`)];
}
