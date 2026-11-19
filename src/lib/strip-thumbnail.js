import { drawStrip, fontsReady } from './frames.js';
import { stripDesign, } from './strip-catalog.js';
import { stripDesignReady, stripIdentity } from './strip-designs.js';
import { FRAME_NAMES } from './frame-list.js';
import { h } from './dom.js';
import { t } from './i18n.js';

const cache = new Map();
/** Small actual-renderer thumbnail, with empty numbered cells (never presented as a guest photograph). */
export function stripThumbnail(id, event, { count = null } = {}) {
  const host=h('span',{class:'wk-designed-strip-thumb','aria-hidden':'true'});
  const key=JSON.stringify([id,stripIdentity(event),event?.theme,count]);
  if(!cache.has(key)){
    if(cache.size>=24)cache.delete(cache.keys().next().value);
    const job=(async()=>{
      await fontsReady();await stripDesignReady(id);
      const n=count||stripDesign(id)?.photos||3;
      const canvas=drawStrip({images:Array(n).fill(null),event,tone:id,layout:n===1?'1':n===4?'4v':'3v',width:128});
      const url=canvas.toDataURL('image/png');canvas.width=canvas.height=0;return url;
    })().catch(error=>{cache.delete(key);throw error;});
    cache.set(key,job);
  }
  cache.get(key).then(src=>{if(host.isConnected)host.replaceChildren(h('img',{src,alt:t(FRAME_NAMES[id]),decoding:'async'}));}).catch(()=>{if(host.isConnected){host.removeAttribute('aria-hidden');host.textContent=t('Pratonton tidak tersedia');}});
  return host;
}
