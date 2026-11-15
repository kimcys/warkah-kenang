/** Optional audio: cache decoding, replace rapid cues, invalidate late loads without blocking UI. */
export function cuePlayer({load,start,allowed}) {
 const cache=new Map(),scopes=new Set();
 function scope(){
  let revision=0,stop=()=>{},disposed=false;
  const cancel=()=>{revision++;stop();stop=()=>{};};
  const api={cancel,dispose(){cancel();disposed=true;scopes.delete(api);},async play(name){
   cancel();const token=revision;if(disposed||!allowed())return false;
   try{
    if(!cache.has(name))cache.set(name,Promise.resolve().then(()=>load(name)).catch(error=>{cache.delete(name);throw error;}));
    const buffer=await cache.get(name);if(disposed||token!==revision||!allowed())return false;
    const handle=start(name,buffer);if(typeof handle!=='function')return false;stop=handle;return true;
   }catch{return false;}
  }};scopes.add(api);return api;
 }
 return {scope,cancel(){scopes.forEach(s=>s.cancel());}};
}
