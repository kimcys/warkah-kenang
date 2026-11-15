import {reducedMotion} from './motion.js';
import {createSoundScope,unlockSound,play as playSnap} from './sound.js';
export const FLOW_TIMINGS={capture:360,line:760,peg:460,seal:480,ring:520};
/** Page-session identities, never a receipt or durable storage. */
export function claimMilestone(ledger,key){if(!key||ledger.has(key))return false;ledger.add(key);return true;}
export function completedStripKey(slots){return slots.length&&slots.every(Boolean)?slots.map(s=>s.id).sort().join('|'):null;}
/** Own all optional motion/audio. Unsupported/reduced/abandoned surfaces remain in their readable base state. */
export function flowFeedback(root,{ledger=new Set(),sound=createSoundScope(),reduce=reducedMotion}={}){
 let disposed=false,revision=0,raf=0,watched=null,intersection=null;const animations=new Set(),timers=new Set();
 const reduced=()=>reduce()||document.documentElement.hasAttribute('data-reduce-motion');
 const settle=()=>{if(watched)intersection?.unobserve(watched);watched=null;revision++;cancelAnimationFrame(raf);raf=0;for(const t of timers)clearTimeout(t);timers.clear();for(const a of animations)a.cancel();animations.clear();sound.cancel();};
 const animate=(el,frames,duration,delay=0)=>{if(!el?.animate||reduced())return;try{const a=el.animate(frames,{duration,delay,easing:'cubic-bezier(.22,.7,.25,1)'});animations.add(a);a.finished.catch(()=>{}).finally(()=>animations.delete(a));}catch{}};
 const later=(fn,delay)=>{const token=revision,t=setTimeout(()=>{timers.delete(t);if(!disposed&&token===revision&&!document.hidden&&root.isConnected)fn();},delay);timers.add(t);};
 function run(kind,key,draw){if(disposed||!claimMilestone(ledger,key))return false;settle();if(document.hidden)return false;root.dataset.feedback=kind;root.dataset.feedbackCount=String(Number(root.dataset.feedbackCount||0)+1);const token=revision;
  raf=requestAnimationFrame(()=>{raf=0;if(disposed||token!==revision||!root.isConnected||document.hidden)return;draw();});return true;
 }
 const gesture=()=>unlockSound();root.addEventListener('pointerdown',gesture,{capture:true});root.addEventListener('keydown',gesture,{capture:true});
 const hidden=()=>{if(document.hidden)settle();};document.addEventListener('visibilitychange',hidden);
 const query=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 const preference=()=>{if(reduced())settle();};query?.addEventListener?.('change',preference);
 const observer=typeof MutationObserver==='function'?new MutationObserver(preference):null;observer?.observe(document.documentElement,{attributes:true,attributeFilter:['data-reduce-motion']});
 intersection=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{if(entries.some(e=>(e.target===root||e.target===watched)&&!e.isIntersecting))settle();}):null;intersection?.observe(root);
 return {settle,
 capture(key,flash,photo){return run('capture','capture:'+key,()=>{watched=photo;intersection?.observe(photo);playSnap('shutter');animate(flash,[{opacity:.22},{opacity:0}],150);animate(photo,[{filter:'brightness(1.12) saturate(.85)',transform:'translateY(2px)'},{filter:'none',transform:'none'}],FLOW_TIMINGS.capture);});},
 line(key,canvas,peg){return run('line','line:'+key,()=>{watched=canvas;intersection?.observe(canvas);sound.play('print');animate(canvas,[{opacity:.3,transform:'translateY(-56px) rotate(-1.4deg)'},{opacity:1,transform:'translateY(0) rotate(.45deg)',offset:.68},{opacity:1,transform:'none'}],FLOW_TIMINGS.line);later(()=>{sound.play('peg');animate(peg,[{transform:'translateY(-6px)'},{transform:'none'}],180);},FLOW_TIMINGS.peg);});},
 seal(key,seal,ring,card){return run('seal','seal:'+key,()=>{sound.play('seal');animate(seal,[{opacity:0,transform:'scale(1.28) rotate(-14deg)'},{opacity:1,transform:'scale(.98) rotate(-9deg)',offset:.72},{opacity:1,transform:'scale(1) rotate(-10deg)'}],FLOW_TIMINGS.seal);animate(ring,[{opacity:0,transform:'scale(.9)'},{opacity:.55,offset:.25},{opacity:0,transform:'scale(1.25)'}],FLOW_TIMINGS.ring,180);animate(card,[{transform:'rotate(-1.4deg)'},{transform:'none'}],FLOW_TIMINGS.seal);});},
 dispose(){if(disposed)return;disposed=true;settle();sound.dispose();root.removeEventListener('pointerdown',gesture,{capture:true});root.removeEventListener('keydown',gesture,{capture:true});document.removeEventListener('visibilitychange',hidden);query?.removeEventListener?.('change',preference);observer?.disconnect();intersection?.disconnect();}
 };
}
