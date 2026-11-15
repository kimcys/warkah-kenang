import { stripDesign } from './strip-catalog.js';
import { layoutFor, stripGeometry } from './strip-layouts.js';
import { t } from './i18n.js';
import '../styles/strip-fonts.css';

const C = { cream:'#F5EDE0', maroon:'#6B2119', ink:'#2B1B18', gold:'#B98A3E', taupe:'#A88D72' };
const families = { body:'"Warkah Strip Jost", "Plus Jakarta Sans", sans-serif', serif:'"Warkah Strip Cormorant Garamond", Georgia, serif', hand:'"Warkah Strip Caveat", cursive', mono:'"Warkah Strip DM Mono", monospace', news:'"Warkah Strip UnifrakturCook", Georgia, serif' };
// System native-script fallbacks remain in the stack. Latin-only decorative faces must never replace names with tofu.
const native = '"Noto Sans Tamil", "Tamil Sangam MN", "PingFang SC", "Microsoft YaHei", sans-serif';
const nativeText = text => /[\u0B80-\u0BFF\u3400-\u9FFF]/u.test(text);
export const stripIdentity = event => ({
  names:[event?.couple?.first,event?.couple?.second].filter(Boolean).join(' & '),
  event:String(event?.name || ''), date:String(event?.dateLabel || event?.date || ''), hashtag:String(event?.hashtag || '')
});
const chars = text => typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(x=>x.segment) : Array.from(text);

/** One geometry contract for all output sizes. The original photo aspect/layout semantics are preserved. */
export function stripDesignGeometry(id, count, layout, event = {}, from = '') {
  const d = stripDesign(id); if (!d) throw new Error('unknown_strip_design');
  if (!Number.isInteger(count) || count < 1 || count > 6) throw new Error('invalid_strip_count');
  const spec = {
    post:[86,24,370,440], news:[42,40,450,390], pass:[44,24,380,360], ticket:[60,18,380,250],
    film:[86,42,64,220], premiere:[86,20,160,440], music:[58,20,180,370], prints:[100,90,230,300]
  }[d.key];
  const [pad,gap,header,footer] = spec;
  const identity = stripIdentity(event);
  const extra = Math.max(0,Math.ceil(chars(identity.names).length/26)-2)*48;
  const top = header + (['film','premiere','music','prints'].includes(d.key)?0:extra);
  const bottom = footer + extra;
  const geo = stripGeometry(layoutFor(count,layout),{width:1000,pad,gap});
  const cells = geo.cells.map((cell,i)=>({...cell,y:cell.y-pad+top,angle:d.key==='prints'?[-.035,.025,-.025,.025,-.02,.02][i]:0}));
  const tail = from || identity.hashtag ? Math.ceil(chars([from,identity.hashtag].filter(Boolean).join(' · ')).length/55)*32+28 : 0;
  const artHeight = Math.ceil(top+geo.areaH+bottom);
  return { width:1000,height:artHeight+tail,artHeight,tail,cells,top,bottom,pad,key:d.key,identity };
}

const fontJobs = new Map();
let seal, sealPromise;
export async function stripDesignReady(id) {
  const design=stripDesign(id);if (!design) return;
  if (!document.fonts) throw new Error('strip_fonts_unavailable');
  const requests=[['body','500'],['serif','500'],['serif','600'],['serif','700'],['serif','italic 500']];
  if(['post','prints','premiere'].includes(design.key))requests.push(['hand','500'],['hand','600']);
  if(['post','pass','film','premiere','music','prints'].includes(design.key))requests.push(['mono','400'],['mono','500']);
  if(design.key==='news')requests.push(['news','700']);
  const fonts=requests.map(([family,weight])=>`${weight} 32px ${families[family].split(',')[0]}`);
  if(design.key==='pass')fonts.push('400 32px "Warkah Strip Libre Barcode 39"');
  await Promise.all(fonts.map(font=>{
    if(!fontJobs.has(font))fontJobs.set(font,document.fonts.load(font).then(loaded=>{if(!loaded.length)throw Error('strip_font_failed:'+font);}).catch(error=>{fontJobs.delete(font);throw error;}));
    return fontJobs.get(font);
  }));
  if(design.key==='post'){
    if(!sealPromise)sealPromise=(async()=>{const image=new Image();image.src='/brand/seal.webp';await image.decode();seal=image;})().catch(error=>{sealPromise=null;throw error;});
    await sealPromise;
  }
}

/** Grapheme wrapping also handles unbroken/native-script names; never horizontally distort a name. */
export function stripTextLines(ctx, value, width) {
  const out=[]; let line='';
  for(const character of chars(String(value||''))) {
    if(character==='\n'){out.push(line.trim());line='';continue;}
    if(line && ctx.measureText(line+character).width>width){out.push(line.trim());line=character.trimStart();}
    else line+=character;
  }
  if(line.trim())out.push(line.trim());
  return out;
}
function text(ctx,value,x,y,w,h,{size=38,min=22,color=C.ink,family='body',align='center',italic=false,weight='500'}={}) {
  value=String(value||''); if(!value)return;
  const face=nativeText(value)?native:(families[family]||families.body);
  let lines,lineH;
  do{ctx.font=`${italic?'italic ':''}${weight} ${size}px ${face}`;lines=stripTextLines(ctx,value,w);lineH=size*1.18;if(lines.length*lineH<=h||size<=min)break;size-=2;}while(size>=min);
  // Geometry reserves generous name space; if a caller supplies unusually long optional text, reflow rather than clip.
  ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='top';
  lines.forEach((line,i)=>ctx.fillText(line,align==='center'?x+w/2:align==='right'?x+w:x,y+i*lineH));
}
const rect=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
function rule(ctx,y,x=40,w=920,color=C.ink,dash=[]) {ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.stroke();ctx.restore();}
function dots(ctx,x,y,w,h,r=5,color=C.maroon){ctx.fillStyle=color;for(let a=x;a<x+w;a+=24)for(const b of [y,y+h]){ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill();}for(let b=y;b<y+h;b+=24)for(const a of [x,x+w]){ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill();}}
function sealAt(ctx,x,y,size){if(seal)ctx.drawImage(seal,x,y,size,size);}
function cover(ctx,img,c){const scale=Math.max(c.w/img.width,c.h/img.height),sw=c.w/scale,sh=c.h/scale;ctx.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,c.x,c.y,c.w,c.h);}

/** Returns a real canvas; no DOM screenshot, sample customer data or runtime dependency. */
export function drawDesignedStrip({images,event,tone,from='',layout,width=1000}) {
  const g=stripDesignGeometry(tone,images.length,layout,event,from),d=stripDesign(tone),{names,date,event:label,hashtag}=g.identity;
  if(!Number.isFinite(width)||width<1||width>2000||g.height>14000||width*Math.ceil(g.height*width/1000)>24000000)throw new Error('strip_canvas_limit');
  const canvas=Object.assign(document.createElement('canvas'),{width,height:Math.ceil(g.height*width/1000)});
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas_unavailable');ctx.scale(width/1000,width/1000);
  const H=g.artHeight,key=d.key,footer=H-g.bottom;
  rect(ctx,0,0,1000,g.height,d.paper);
  if(key==='post'){
    ctx.save();ctx.beginPath();ctx.rect(0,0,1000,H);ctx.clip();
    for(let a=-H;a<1000;a+=140){ctx.save();ctx.translate(a,0);ctx.rotate(Math.PI/4);rect(ctx,0,-2000,25,H*3,C.maroon);rect(ctx,70,-2000,25,H*3,C.taupe);ctx.restore();}
    ctx.restore();rect(ctx,32,32,936,H-64,C.cream);
    text(ctx,t('POS UDARA · KENANGAN'),70,65,860,45,{size:24,family:'mono',color:C.maroon});
    text(ctx,names,70,125,860,g.top-225,{size:76,family:'serif',italic:true,color:C.ink});
    text(ctx,[label,date].filter(Boolean).join(' · '),80,g.top-100,840,82,{size:27,min:22});
  }else if(key==='news'){
    text(ctx,'Warta Pengantin',50,42,900,105,{size:92,family:'news',weight:'700'});rule(ctx,158);rule(ctx,208);
    text(ctx,[t('EDISI KENANGAN'),date].filter(Boolean).join('   ·   '),65,169,870,34,{size:24,family:'mono'});
    text(ctx,t('Hari bahagia'),60,235,880,65,{size:48,family:'serif',italic:true});
    text(ctx,names,50,310,900,g.top-325,{size:72,min:32,color:C.maroon,family:'serif',weight:'700'});
  }else if(key==='pass'){
    rect(ctx,0,0,1000,110,C.maroon);text(ctx,names,45,25,910,75,{size:48,family:'serif',italic:true,color:C.cream});
    text(ctx,t('DUA'),45,150,350,100,{size:90,align:'left',color:C.maroon});text(ctx,'→',420,165,160,80,{size:64,color:C.maroon});text(ctx,t('SATU'),605,150,350,100,{size:90,align:'right',color:C.maroon});
    text(ctx,t('Dua hati · Satu cerita'),45,260,910,80,{size:25,family:'mono'});
    text(ctx,label,45,320,910,g.top-330,{size:27,min:22});
  }else if(key==='ticket'){
    rect(ctx,0,0,1000,H,C.maroon);rect(ctx,25,20,950,H-40,C.cream);dots(ctx,42,40,916,H-80,8);
    text(ctx,t('Hari Bahagia'),80,70,840,100,{family:'serif',italic:true,size:77,color:C.maroon});
    rule(ctx,200,80,840,C.maroon);text(ctx,[label,date].filter(Boolean).join('\n'),85,225,830,g.top-240,{size:34,min:24,color:C.maroon});
  }else if(key==='film'||key==='premiere'){
    for(let y=24;y<H-25;y+=78)for(const x of [25,945])rect(ctx,x,y,30,42,C.cream);
    if(key==='film')text(ctx,t('KENANGAN · FILEM'),95,24,810,35,{size:22,family:'mono',color:C.gold});
    else{rect(ctx,85,38,830,88,C.cream);dots(ctx,90,42,820,80,3,C.maroon);text(ctx,t('TAYANGAN PERDANA'),110,61,780,55,{size:45,family:'serif',color:C.maroon,weight:'700'});}
  }else if(key==='music'){
    text(ctx,[t('Senarai kenangan'),names].filter(Boolean).join(' · '),50,35,900,120,{size:37,family:'serif',color:C.maroon});
    ctx.fillStyle=C.maroon;ctx.beginPath();ctx.roundRect(25,150,950,H-200,32);ctx.fill();
  }else if(key==='prints'){
    ctx.strokeStyle=C.maroon;ctx.lineWidth=24;ctx.strokeRect(12,12,976,H-24);
    text(ctx,t('Kenangan Manis'),70,65,860,125,{size:82,family:'serif',italic:true,color:C.maroon});
  }

  g.cells.forEach((cell,i)=>{
    ctx.save();ctx.translate(cell.x+cell.w/2,cell.y+cell.h/2);ctx.rotate(cell.angle);ctx.translate(-cell.x-cell.w/2,-cell.y-cell.h/2);
    if(key==='prints'){
      ctx.shadowColor='#2B1B1840';ctx.shadowBlur=12;ctx.shadowOffsetY=7;rect(ctx,cell.x-22,cell.y-22,cell.w+44,cell.h+76,'#FFFDF9');ctx.shadowColor='transparent';
    }
    if(key==='post'){dots(ctx,cell.x-12,cell.y-12,cell.w+24,cell.h+24,6,'#FFFDF9');}
    if(key==='pass'){ctx.save();ctx.beginPath();ctx.roundRect(cell.x,cell.y,cell.w,cell.h,12);ctx.clip();}
    if(images[i])cover(ctx,images[i],cell);else{rect(ctx,cell.x,cell.y,cell.w,cell.h,'#D8C6AE');text(ctx,String(i+1),cell.x,cell.y+cell.h/2-24,cell.w,55,{size:32,color:'#5E4636',family:'mono'});}
    if(key==='pass')ctx.restore();
    ctx.strokeStyle=key==='news'?C.ink:key==='music'?C.maroon:C.taupe;ctx.lineWidth=2;ctx.strokeRect(cell.x,cell.y,cell.w,cell.h);
    if(key==='prints')text(ctx,String(i+1).padStart(2,'0'),cell.x,cell.y+cell.h+12,cell.w,40,{size:28,family:'hand',align:i%2?'right':'left'});
    if(key==='film')text(ctx,String(i+1).padStart(2,'0'),cell.x,cell.y+cell.h+10,cell.w,28,{size:19,family:'mono',align:'left',color:C.gold});
    if(key==='news' && layout==='3v' && i===1)text(ctx,t('SETIAP GAMBAR, SEBUAH KENANGAN'),cell.x,cell.y+cell.h+8,cell.w,28,{size:23,family:'serif',weight:'700'});
    ctx.restore();
  });

  if(key==='post'){
    text(ctx,t('KEPADA'),70,footer+45,620,40,{size:24,family:'mono',align:'left'});
    text(ctx,names,70,footer+100,620,g.bottom-230,{size:50,family:'hand',align:'left'});
    rule(ctx,H-135,70,620,C.ink);text(ctx,date,70,H-115,620,50,{size:27,family:'mono',align:'left'});sealAt(ctx,760,H-230,155);
  }else if(key==='news'){
    rule(ctx,footer+40);text(ctx,label,50,footer+70,900,95,{size:36,family:'serif',weight:'700'});
    rule(ctx,footer+180);
    text(ctx,t('Terima kasih kerana berkongsi kenangan.'),55,footer+210,420,110,{size:30,family:'serif',align:'left'});
    text(ctx,t('Simpan detik istimewa, satu gambar pada satu masa.'),525,footer+210,420,125,{size:30,family:'serif',align:'left'});
    rule(ctx,H-40);
  }else if(key==='pass'){
    rule(ctx,footer+40,45,910,C.maroon,[10,8]);
    text(ctx,t('KENANGAN'),45,footer+70,910,45,{size:23,family:'mono',align:'left'});
    text(ctx,[label,date].filter(Boolean).join('\n'),45,footer+125,650,g.bottom-190,{size:30,family:'mono',align:'left'});
    // Pure decorative barcode. It is deliberately unrelated to any event access credential.
    ctx.font='64px "Warkah Strip Libre Barcode 39"';ctx.fillStyle=C.ink;ctx.textAlign='right';ctx.textBaseline='top';ctx.fillText('*KENANGAN*',950,H-110);
  }else if(key==='ticket'){
    rule(ctx,footer+35,80,840,C.maroon);text(ctx,names,80,footer+65,840,g.bottom-130,{size:57,family:'serif',color:C.maroon});
  }else if(key==='premiere'){
    rect(ctx,90,footer+45,820,g.bottom-110,C.ink);
    ctx.save();ctx.beginPath();ctx.rect(90,footer+45,820,48);ctx.clip();for(let a=50;a<1000;a+=100){ctx.save();ctx.translate(a,footer+40);ctx.rotate(.55);rect(ctx,0,-80,40,190,C.cream);ctx.restore();}ctx.restore();
    text(ctx,names,115,footer+125,770,g.bottom-265,{size:60,family:'hand',color:C.cream});rule(ctx,H-145,110,780,C.cream);
    text(ctx,[label,date].filter(Boolean).join(' · '),115,H-125,770,80,{size:26,family:'mono',color:C.cream});
  }else if(key==='music'){
    text(ctx,t('LAGU KITA'),60,footer+40,880,40,{size:24,align:'left',color:C.cream});text(ctx,names,60,footer+95,880,g.bottom-230,{size:49,family:'serif',italic:true,align:'left',color:C.cream});
    rule(ctx,H-175,65,870,C.cream);ctx.fillStyle=C.cream;ctx.beginPath();ctx.arc(370,H-175,7,0,7);ctx.fill();
    // Playback-like symbols are baked ink only, never interactive controls or a claim of playable music.
    text(ctx,'↔     |◀       ▶       ▶|     ↻',65,H-135,870,55,{size:37,color:C.cream});
  }else if(key==='prints'){
    text(ctx,names,80,footer+40,840,g.bottom-180,{size:59,family:'hand',color:C.maroon});
    ctx.strokeStyle=C.maroon;ctx.lineWidth=2;ctx.strokeRect(80,H-140,840,95);
    text(ctx,t('TIKET KENANGAN'),100,H-120,300,60,{size:30,family:'serif',weight:'700',color:C.maroon});
    text(ctx,[label,date].filter(Boolean).join('\n'),430,H-120,450,70,{size:23,family:'mono'});
  }else{
    text(ctx,names,80,footer+60,840,g.bottom-145,{size:62,family:key==='prints'?'hand':'serif',italic:key!=='prints',color:key==='film'?C.cream:C.maroon});
    text(ctx,[label,date].filter(Boolean).join(' · '),80,H-105,840,70,{size:27,family:'mono',color:key==='film'?C.gold:C.ink});
  }
  // Optional sender remains opt-in via `from`; no sample captions or names are baked in.
  const dark=['film','premiere'].includes(key);
  const line=[from ? t('dari {name}',{name:from}) : '',hashtag].filter(Boolean).join(' · ');
  if(line)text(ctx,line,55,H+10,890,g.tail-10,{size:21,min:18,color:dark?C.cream:C.maroon});
  return canvas;
}
