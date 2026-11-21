import {h} from './dom.js';
import BUSINESS from '../../shared/business.json';
import instagram from '../assets/social/instagram.svg?raw';
import threads from '../assets/social/threads.svg?raw';
import tiktok from '../assets/social/tiktok.svg?raw';
const icons={instagram,threads,tiktok};
/** Local, user-supplied brand artwork. No social embeds, SDKs or tracking requests. */
export const socialLinks=()=>h('div',{class:'wk-social-links'},BUSINESS.social.map(({id,label,url})=>h('a',{href:url,target:'_blank',rel:'noopener noreferrer'},h('span',{class:'wk-social-icon','aria-hidden':'true',html:icons[id]}),h('span',{},label))));
