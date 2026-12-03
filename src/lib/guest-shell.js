import { displayNames } from "./names.js";
import { h,icon } from './dom.js';
import { t,langSwitch } from './i18n.js';
import { soundSwitch } from './sound.js';
import { changeEventPath,guestDestination,readGuestPage,saveGuestPage } from './guest-navigation.js';
import { recoveryLink } from './upload-recovery.js';
import { currentDemoVariant } from './demo-context.js';
export function guestHeader({event,slug,go,onLanguage,title,back,preferences=false}) {
  return h('header',{class:'wk-ui wk-guest-header','data-event-theme':''},
    h('div',{class:'wk-guest-brand'},back?h('button',{class:'wk-btn',type:'button',onclick:back},icon('back'),t('Kembali')):h('span',{class:'wk-guest-wordmark'},'warkah'),
      h('div',{},h('p',{},`${displayNames(event.couple.first, event.couple.second)}`),h('strong',{},event.name||''))),
    preferences?h('div',{class:'wk-guest-preferences'},soundSwitch({compact:true}),langSwitch(onLanguage)):null,
    h('nav',{'aria-label':t('Navigasi majlis')},h('a',{href:`/${slug}`,onclick:e=>{e.preventDefault();go(`/${slug}`);}},t('Halaman majlis')),slug==='demo'?null:h('a',{href:changeEventPath(slug),onclick:e=>{e.preventDefault();go(changeEventPath(slug));}},t('Tukar majlis')),recoveryLink({slug,go:path=>go(guestDestination(slug,'create',`${location.pathname}${location.search}`)+'?recovery=1')})),
    title?h('h1',{tabindex:'-1'},t(title)):null);
}
// Preserve position around a language render. A+ already scales in place.
export function guestReading({slug,screen,mount,rerender,demoVariant=currentDemoVariant()}) {
 let alive=true;const initial=readGuestPage(slug,screen,demoVariant);
 const remember=()=>saveGuestPage(slug,screen,{y:window.scrollY},demoVariant);
 mount?.(()=>{alive=false;remember();});
 return {language:()=>{remember();rerender();},restore:()=>requestAnimationFrame(()=>{if(alive)window.scrollTo(0,initial?.y||0);})};
}
