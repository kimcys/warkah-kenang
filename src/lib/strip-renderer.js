import { stripDesignReady } from "./strip-designs.js";
import { LIMITS } from '../../shared/limits.ts';
import { drawStrip, applyLook, fontsReady } from './frames.js';
/** Serialized latest-only renderer. Decode/filter each immutable source once per look; never JPEG-encode while editing. */
export function stripRenderer({onPreview,onState,decode=defaultDecode,draw=drawStrip,encode=defaultEncode,ready=async options=>{ await fontsReady(); await stripDesignReady(options.frame); }}) {
  let version=0,pending=null,running=false,disposed=false;
  const sources=new Map(),looks=new Map();
  async function image(shot,look){
    if(!shot)return null;
    const key=shot.id+'\n'+shot.url;
    if(!sources.has(key))sources.set(key,(async()=>{try{return {value:await decode(shot.url)};}catch(error){return {error};}})());
    const outcome=await sources.get(key);if(outcome.error){sources.delete(key);throw outcome.error;}const raw=outcome.value;if(disposed)throw new Error("disposed");
    if(!look||look==='none')return raw;
    const styled=key+'\n'+look;
    if(!looks.has(styled)){
      const canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(raw.width,raw.height));canvas.width=Math.round(raw.width*scale);canvas.height=Math.round(raw.height*scale);const ctx=canvas.getContext('2d');ctx.drawImage(raw,0,0,canvas.width,canvas.height);applyLook(ctx,canvas.width,canvas.height,look);looks.set(styled,canvas);
    }
    return looks.get(styled);
  }
  async function run(){
    if(running)return;running=true;
    while(pending&&!disposed){
      const job=pending;pending=null;
      try{
        await ready(job.options);
        if(disposed||job.id!==version)continue;
        if(job.options.final&&(!job.options.shots.length||job.options.shots.some(s=>!s)))throw new Error("incomplete_strip");
        const images=await Promise.all(job.options.shots.map(s=>image(s,job.options.look)));
        if(disposed||job.id!==version)continue;
        const args={images,event:job.options.event,tone:job.options.frame,from:job.options.from,layout:job.options.layout};
        const canvas=draw({...args,width:460});onPreview(canvas);
        if(job.options.final){
          if(disposed||job.id!==version)continue;
          const full=draw({...args,width:1000});
          let blob;
          try{blob=await encode(full);}finally{full.width=full.height=0;}
          if(!blob?.size)throw new Error('empty_render');
          if(blob.size>LIMITS.imageBytes)throw new Error('image_too_large');
          if(!disposed&&job.id===version)onState({state:'ready',blob,revision:job.id});
        }
        else if(!disposed&&job.id===version)onState({state:'preview',blob:null,revision:job.id});
      }catch(error){if(!disposed&&job.id===version)onState({state:'failed',blob:null,error,revision:job.id});}
    }
    running=false;
  }
  return {request(options){if(disposed)return null;const id=++version;pending={id,options:{...options,event:structuredClone(options.event),shots:options.shots.map(s=>s&&({...s}))}};onState({state:'preparing',blob:null,revision:id});queueMicrotask(run);return id;},dispose(){disposed=true;version++;pending=null;for(const p of sources.values())p.then(result=>result.value?.close?.()).catch(()=>{});for(const c of looks.values())c.width=c.height=0;sources.clear();looks.clear();}};
}
async function defaultDecode(src){const image=new Image();image.src=src;await image.decode();return image;}
const defaultEncode=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('encode_failed')),'image/jpeg',.88));
