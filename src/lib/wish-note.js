import {h} from './dom.js';
import paperUrl from '../assets/wishes/handmade-paper-v1.webp';
export const WISH_SEAL_URL='/brand/seal-w.webp'; // Same real mark as hero-open.js / guest landing.
export const WISH_PAPER_URL=paperUrl;
export const WISH_TONES={
 cream:{bg:'#FBF3E4',ink:'#4A3524',line:'#CDB88A',filter:'brightness(1)'},
 maroon:{bg:'#6B2119',ink:'#F5EDE0',line:'#B98A3E',filter:'sepia(1) saturate(3) hue-rotate(315deg) brightness(.38)'},
 taupe:{bg:'#E9DCCD',ink:'#3E2C26',line:'#A88D72',filter:'saturate(.5) brightness(.93)'},
 night:{bg:'#2B1B18',ink:'#F5EDE0',line:'#B98A3E',filter:'grayscale(1) brightness(.22)'},
 sage:{bg:'#E6EFE4',ink:'#2F4A2A',line:'#7EA787',filter:'sepia(.2) hue-rotate(35deg) saturate(.6)'},
 rose:{bg:'#FBE9EE',ink:'#7A2E48',line:'#E08AA5',filter:'sepia(.25) hue-rotate(315deg) saturate(.7)'}
};
export const wishTone = tone => WISH_TONES[tone]?tone:'cream';
/** Decorative paper/seal never conveys sent/approved state. Text remains native, selectable and wrapped. */
export function wishNote({message='',tone='cream',className='',compact=false,by=''}={}){
 tone=wishTone(tone);const root=h('blockquote',{class:`wk-wish-note ${className}`,'data-wish-note':'v1','data-tone':tone,'data-compact':String(compact)});
 const paper=h('img',{class:'wk-wish-paper',src:paperUrl,alt:'','aria-hidden':'true',draggable:'false'});
 const sealImage=h('img',{src:WISH_SEAL_URL,alt:'',draggable:'false'});
 const seal=h('span',{class:'wk-wish-seal','aria-hidden':'true'},sealImage,h('i',{class:'wk-wish-ring'}));
 const body=h('span',{class:'wk-wish-body'}),text=h('span',{class:'wk-wish-text'},String(message||''));body.append(text);
 if(by)body.append(h('cite',{class:'wk-wish-by'},by));
 root.style.setProperty('--note-ink',WISH_TONES[tone].ink);root.style.setProperty('--note-filter',WISH_TONES[tone].filter);
 paper.addEventListener('error',()=>{root.dataset.paperFailed='true';root.style.setProperty('--note-ink','#4A3524');paper.hidden=true;},{once:true});sealImage.addEventListener('error',()=>seal.hidden=true,{once:true});root.append(paper,seal,body);return root;
}
let ready;
export function wishArtworkReady(){return ready||=Promise.all([paperUrl,WISH_SEAL_URL].map(src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('wish_artwork_unavailable'));img.src=src;}))).catch(error=>{ready=null;throw error;});}
/** Same art, tint and stamp position for JPEG exports. No text/submission/identity changes. */
export async function drawWishPaper(ctx,{x=0,y=0,width,height,tone='cream'}){
 const [paper,seal]=await wishArtworkReady(),c=WISH_TONES[wishTone(tone)];
 ctx.save();
 if('filter' in ctx){ctx.filter=c.filter;ctx.drawImage(paper,x,y+height*.085,width,height*.915);ctx.filter='none';}
 else {const layer=document.createElement('canvas');layer.width=Math.ceil(width);layer.height=Math.ceil(height*.915);const lc=layer.getContext('2d');lc.drawImage(paper,0,0,layer.width,layer.height);if(wishTone(tone)!=='cream'){lc.globalCompositeOperation='source-atop';lc.globalAlpha=.88;lc.fillStyle=c.bg;lc.fillRect(0,0,layer.width,layer.height);}ctx.drawImage(layer,x,y+height*.085,width,height*.915);layer.width=layer.height=0;}
 const size=width*.25;ctx.drawImage(seal,x+(width-size)/2,y,size,size);ctx.restore();
}
