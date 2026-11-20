import {h} from './dom.js';
import {t} from './i18n.js';

/** Display decoration only: one original video element, no source/filter/export mutation. */
export function clipFilm(frame,viewport,media,{type='video',compact=false}={}) {
 const scope=new AbortController();let disposed=false,visible=true,waiting=false;
 frame.classList.add('wk-clip-film');frame.dataset.filmMotion='still';
 const rail=()=>h('div',{class:'wk-clip-film-rail','aria-hidden':'true'},h('div',{class:'wk-clip-film-belt'},Array.from({length:40},()=>h('i',{}))));
 const head=h('div',{class:'wk-clip-film-edge','aria-hidden':'true'},h('span',{},'WARKAH · KENANG'),h('span',{},t(type==='boomerang'?'Boomerang':'Video')));
 frame.replaceChildren(head,rail(),viewport,rail());
 const sync=()=>{if(!disposed)frame.dataset.filmMotion=!compact&&visible&&!document.hidden&&!waiting&&!media.paused&&!media.ended&&!media.error&&media.readyState>=3?'running':'still';};
 const sizing=()=>{if(disposed)return;if(media.videoWidth>0&&media.videoHeight>0)frame.style.setProperty('--wk-film-ratio',String(media.videoWidth/media.videoHeight));};
 for(const event of ['play','playing','pause','ended','error','emptied','seeking','seeked'])media.addEventListener(event,()=>{waiting=['seeking','emptied'].includes(event);sync();},{signal:scope.signal});
 media.addEventListener('waiting',()=>{waiting=true;sync();},{signal:scope.signal});
 for(const event of ['loadedmetadata','loadeddata','resize'])media.addEventListener(event,()=>{sizing();sync();},{signal:scope.signal});
 document.addEventListener('visibilitychange',sync,{signal:scope.signal});
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{if(disposed)return;visible=entries[0]?.isIntersecting??true;sync();},{threshold:0}):null;
 observer?.observe(frame);sizing();sync();
 return{dispose(){disposed=true;scope.abort();observer?.disconnect();frame.dataset.filmMotion='still';}};
}
