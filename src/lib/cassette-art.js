import '../styles/strip-fonts.css';
import{h}from'./dom.js';import{t}from'./i18n.js';
import shell from'../assets/audio/cassette-shell-v1.webp';
export const CASSETTE_SHELL_URL=shell;
const NS='http://www.w3.org/2000/svg';
function hub(){const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('class','wk-cassette-rotor');svg.setAttribute('aria-hidden','true');
 for(let i=0;i<6;i++){const tooth=document.createElementNS(NS,'rect');for(const[k,v]of Object.entries({x:43,y:4,width:14,height:20,rx:2,fill:'#DAD6C3',stroke:'#979582','stroke-width':1,transform:`rotate(${i*60} 50 50)`}))tooth.setAttribute(k,String(v));svg.append(tooth);}return svg;}
/** Static art also serves gallery/venue thumbnails. No audio request or motion by itself. */
export function cassetteArt({name='',compact=false}={}){
 const image=h('img',{class:'wk-cassette-shell',src:shell,alt:'',draggable:'false','aria-hidden':'true'});
 const label=h('span',{class:'wk-cassette-label'},h('span',{class:'wk-cassette-dot','aria-hidden':'true'}),h('span',{class:'wk-cassette-hand'},t('Nota suara')),h('span',{class:'wk-cassette-brand'},'WARKAH · KENANG'));
 const sender=h('span',{class:'wk-cassette-from'},name||t('Tetamu'));
 const el=h('div',{class:'wk-cassette-art','data-compact':String(compact)},image,label,sender,h('span',{class:'wk-cassette-hub is-left'},hub()),h('span',{class:'wk-cassette-hub is-right'},hub()));
 image.addEventListener('error',()=>{image.hidden=true;el.dataset.artFailed='true';},{once:true});
 return{el,update:({name:next}={})=>{if(next!==undefined)sender.textContent=next||t('Tetamu');}};
}
