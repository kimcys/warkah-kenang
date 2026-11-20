import {fullTextLines} from './still-card-export.js';
import {h} from './dom.js';
import {t} from './i18n.js';
import {memoryCard} from './memory-card.js';
import {captionPages,venueDwell} from './venue-reading.js';
import {reducedMotion} from './motion.js';
export function venueCard(m,{event,seconds=7,highlight=false,onDuration=()=>{},pageLimit=110}){
 let pages=captionPages(m.message,pageLimit);const card=memoryCard({...m,message:m.type==='message'?pages[0]:''},{event,size:m.type==='voice'?'thumb':'full'});
 const caption=h('p',{class:'wk-venue-caption'},m.type==='message'?'':pages[0]);
 const counter=h('p',{class:'wk-venue-page',role:'status'},pages.length>1?`1 / ${pages.length}`:'');
 const root=h('section',{class:'wk-ui wk-venue-card','data-event-theme':'','data-memory-id':m.id},card.el,caption,counter);
 let page=0,disposed=false,timer,frame=0,lastMeasure='';const born=performance.now();
 const show=()=>{counter.textContent=pages.length>1?`${page+1} / ${pages.length}`:'';if(m.type==='message')card.update({message:pages[page]});else caption.textContent=pages[page];};
 const startPages=()=>{clearInterval(timer);if(pages.length>1)timer=setInterval(()=>{if(disposed)return;page=(page+1)%pages.length;show();},5000);};startPages();
 const fit=()=>{if(disposed||!root.isConnected)return;const target=m.type==='message'?root.querySelector('.wk-wish-text'):caption,style=getComputedStyle(target),width=target.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);if(width<=0)return;
  const key=`${width}:${style.font}`;if(key===lastMeasure)return;lastMeasure=key;const ctx=document.createElement('canvas').getContext('2d');ctx.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const lines=fullTextLines(ctx,m.message,width);pages=Array.from({length:Math.ceil(lines.length/3)},(_,i)=>lines.slice(i*3,i*3+3).join('\n'));if(!pages.length)pages=[''];page=0;show();startPages();onDuration((performance.now()-born)/1000+venueDwell({seconds,pages:pages.length,type:m.type,duration:card.media?.duration,fallbackDuration:m.type==='video'?event.videoMaxSeconds:0,highlight}));};
 const scheduleFit=()=>{if(disposed)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(fit);};
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(scheduleFit):null;observer?.observe(root);scheduleFit();document.fonts?.ready.then(scheduleFit);
 const media=card.media;
 if(media){media.muted=true;media.controls=false;media.loop=true;if(media.tagName==='AUDIO')media.remove();else if(!reducedMotion())media.play().catch(()=>{});
  const measured=()=>{if(!disposed)onDuration(venueDwell({seconds,pages:pages.length,type:m.type,duration:media.duration,fallbackDuration:m.type==='video'?event.videoMaxSeconds:0,highlight}));};media.addEventListener('loadedmetadata',measured);media.addEventListener('durationchange',measured);}
 root.querySelectorAll('button,input,details').forEach(el=>el.remove());
 return{el:root,get dwell(){return venueDwell({seconds,pages:pages.length,type:m.type,fallbackDuration:m.type==='video'?event.videoMaxSeconds:0,highlight});},dispose(){disposed=true;clearInterval(timer);cancelAnimationFrame(frame);observer?.disconnect();card.dispose();}};
}
