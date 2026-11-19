import { stripDesign } from './strip-catalog.js';
import { layoutFor, stripGeometry } from './strip-layouts.js';
import { t } from './i18n.js';
import '../styles/strip-fonts.css';
import { families, chars, stripTextLines, text, rect } from './strip-kit.js';
import { ART_SPECS, drawArt } from './strip-art.js';
export { stripTextLines };

export const stripIdentity = event => ({
  names:[event?.couple?.first,event?.couple?.second].filter(Boolean).join(' & '),
  event:String(event?.name || ''), date:String(event?.dateLabel || event?.date || ''), hashtag:String(event?.hashtag || '')
});

/** One geometry contract for all output sizes. The original photo aspect/layout semantics are preserved. */
export function stripDesignGeometry(id, count, layout, event = {}, from = '') {
  const d = stripDesign(id); if (!d) throw new Error('unknown_strip_design');
  if (!Number.isInteger(count) || count < 1 || count > 6) throw new Error('invalid_strip_count');
  const spec = ART_SPECS[d.key]; if (!spec) throw new Error('unknown_strip_design');
  const { pad, gap } = spec;
  const identity = stripIdentity(event);
  // Long names get more room at one end of the strip, in steps, so they are never squeezed below a readable size.
  const extra = Math.max(0,Math.ceil(chars(identity.names).length/26)-2)*48;
  const grow = spec.grow || 'bottom';
  const top = spec.top + (grow==='top'?extra:0);
  const bottom = spec.bottom + (grow==='bottom'?extra:0);
  const left = spec.left || 0, right = spec.right || 0;
  const geo = stripGeometry(layoutFor(count,layout),{width:1000-left-right,pad,gap});
  const cells = geo.cells.map((cell,i)=>({...cell,x:cell.x+left,y:cell.y-pad+top,angle:spec.angles?spec.angles[i]:0}));
  const tail = from || identity.hashtag ? Math.ceil(chars([from,identity.hashtag].filter(Boolean).join(' · ')).length/55)*32+28 : 0;
  const artHeight = Math.ceil(top+geo.areaH+bottom);
  return { width:1000,height:artHeight+tail,artHeight,tail,cells,top,bottom,pad,gap,key:d.key,identity };
}

const fontJobs = new Map();
let seal, sealPromise;
// Every strip face is small and cached after the first load, so every design simply waits for all of them.
const FONT_REQUESTS = [['body','500'],['body','600'],['serif','500'],['serif','600'],['serif','700'],['serif','italic 500'],['serif','italic 600'],['hand','500'],['hand','600'],['mono','400'],['mono','500'],['news','700']];
export async function stripDesignReady(id) {
  const design=stripDesign(id);if (!design) return;
  if (!document.fonts) throw new Error('strip_fonts_unavailable');
  const fonts=FONT_REQUESTS.map(([family,weight])=>`${weight} 32px ${families[family].split(',')[0]}`);
  fonts.push('400 32px "Warkah Strip Libre Barcode 39"');
  await Promise.all(fonts.map(font=>{
    if(!fontJobs.has(font))fontJobs.set(font,document.fonts.load(font).then(loaded=>{if(!loaded.length)throw Error('strip_font_failed:'+font);}).catch(error=>{fontJobs.delete(font);throw error;}));
    return fontJobs.get(font);
  }));
  if(['post'].includes(design.key)){
    if(!sealPromise)sealPromise=(async()=>{const image=new Image();image.src='/brand/seal.webp';await image.decode();seal=image;})().catch(error=>{sealPromise=null;throw error;});
    await sealPromise;
  }
}

/** Returns a real canvas; no DOM screenshot, sample customer data or runtime dependency. */
export function drawDesignedStrip({images,event,tone,from='',layout,width=1000}) {
  const g=stripDesignGeometry(tone,images.length,layout,event,from),{hashtag}=g.identity;
  if(!Number.isFinite(width)||width<1||width>2000||g.height>14000||width*Math.ceil(g.height*width/1000)>24000000)throw new Error('strip_canvas_limit');
  const canvas=Object.assign(document.createElement('canvas'),{width,height:Math.ceil(g.height*width/1000)});
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas_unavailable');ctx.scale(width/1000,width/1000);
  const [tailPaper,tailInk]=ART_SPECS[g.key].tail;
  rect(ctx,0,0,1000,g.height,tailPaper);
  drawArt(ctx,g,images,{seal});
  // Optional sender remains opt-in via `from`; no sample captions or names are baked in.
  const line=[from ? t('dari {name}',{name:from}) : '',hashtag].filter(Boolean).join(' · ');
  if(line)text(ctx,line,55,g.artHeight+10,890,g.tail-10,{size:21,min:18,color:tailInk});
  return canvas;
}
