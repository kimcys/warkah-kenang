// Drawing helpers shared by every designed photo strip (strip-designs.js and strip-art.js). Canvas units: the strip is 1000 wide.
export const C = { cream:'#F5EDE0', maroon:'#6B2119', ink:'#2B1B18', gold:'#B98A3E', taupe:'#A88D72' };
export const families = { body:'"Warkah Strip Jost", "Plus Jakarta Sans", sans-serif', serif:'"Warkah Strip Cormorant Garamond", Georgia, serif', hand:'"Warkah Strip Caveat", cursive', mono:'"Warkah Strip DM Mono", monospace', news:'"Warkah Strip UnifrakturCook", Georgia, serif' };
// System native-script fallbacks remain in the stack. Latin-only decorative faces must never replace names with tofu.
const native = '"Noto Sans Tamil", "Tamil Sangam MN", "PingFang SC", "Microsoft YaHei", sans-serif';
const nativeText = text => /[஀-௿㐀-鿿]/u.test(text);
export const chars = text => typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(x=>x.segment) : Array.from(text);
const TAU = Math.PI * 2;

/**
 * Wraps at spaces, like printed text. A single word wider than the line (an unbroken or native-script name) is the only thing split,
 * and then by grapheme, so a name is never horizontally distorted and never cut inside a character.
 */
export function stripTextLines(ctx, value, width) {
  const out=[];
  for (const para of String(value||'').split('\n')) {
    let line='';
    // Words keep their trailing space ("Aiman " "& " "Alyana"); no regex lookbehind, which older iPhones cannot parse.
    const words = para.split(/(\s+)/).reduce((acc, part, i) => { if (i % 2) acc[acc.length - 1] += part; else acc.push(part); return acc; }, []);
    for (const word of words) {
      if (!word) continue;
      if (!line || ctx.measureText(line+word).width<=width) { line+=word; }
      else { out.push(line.trim()); line=word.trimStart(); }
      if (ctx.measureText(line.trimEnd()).width>width) {
        // One word longer than the line: break it by grapheme.
        let piece='';
        for (const ch of chars(line)) {
          if (piece && ctx.measureText(piece+ch).width>width) { out.push(piece.trim()); piece=ch.trimStart(); } else piece+=ch;
        }
        line=piece;
      }
    }
    if (line.trim()) out.push(line.trim()); else if (!para) out.push('');
  }
  while (out.length && out[out.length-1]==='') out.pop();
  return out;
}
const fontOf = (value, family, size, weight, italic) => `${italic?'italic ':''}${weight} ${size}px ${nativeText(value)?native:(families[family]||families.body)}`;

/** Fits text into a box: shrinks from `size` down to `min`, wrapping at spaces. `track` adds letter spacing (em), for small capitals. */
export function text(ctx,value,x,y,w,h,{size=38,min=22,color=C.ink,family='body',align='center',italic=false,weight='500',track=0,lineHeight=1.18,valign='top'}={}) {
  value=String(value||''); if(!value)return 0;
  let lines,lineH;
  setTrack(ctx,0);
  do{ctx.font=fontOf(value,family,size,weight,italic);setTrack(ctx,track*size);lines=stripTextLines(ctx,value,w);lineH=size*lineHeight;if(lines.length*lineH<=h||size<=min)break;size-=2;}while(size>=min);
  ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='top';
  const dy = valign==='middle' ? Math.max(0,(h-lines.length*lineH)/2) : valign==='bottom' ? Math.max(0,h-lines.length*lineH) : 0;
  // Letter spacing adds space after the last letter too; shift centred/right text back by half/all of it so it stays optically centred.
  const trail = track ? track*size : 0;
  lines.forEach((line,i)=>ctx.fillText(line,(align==='center'?x+w/2+trail/2:align==='right'?x+w+trail:x),y+dy+i*lineH));
  setTrack(ctx,0);
  return lines.length*lineH;
}
function setTrack(ctx,px){ if('letterSpacing' in ctx) ctx.letterSpacing=`${px}px`; }
export const rect=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
export function rule(ctx,y,x=40,w=920,color=C.ink,dash=[],width=2) {ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.stroke();ctx.restore();}
export function dots(ctx,x,y,w,h,r=5,color=C.maroon){ctx.fillStyle=color;for(let a=x;a<x+w;a+=24)for(const b of [y,y+h]){ctx.beginPath();ctx.arc(a,b,r,0,TAU);ctx.fill();}for(let b=y;b<y+h;b+=24)for(const a of [x,x+w]){ctx.beginPath();ctx.arc(a,b,r,0,TAU);ctx.fill();}}
export function cover(ctx,img,c){const scale=Math.max(c.w/img.width,c.h/img.height),sw=c.w/scale,sh=c.h/scale;ctx.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,c.x,c.y,c.w,c.h);}

/** The same "random" numbers every time for a seed, so a strip never changes between the preview and the saved picture. */
export function seeded(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

/** Paper: fine grain and a few fibres over a flat colour, so the strip reads as printed stock rather than a screen fill. */
export function grain(ctx,x,y,w,h,{seed=1,dark=false,amount=1}={}) {
  const rnd=seeded(seed); ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
  const n=Math.round(w*h/260*amount);
  for(let i=0;i<n;i++){ ctx.fillStyle = (rnd()<.5) === dark ? `rgba(255,255,255,${.025+rnd()*.05})` : `rgba(60,40,25,${.025+rnd()*.05})`; ctx.fillRect(x+rnd()*w,y+rnd()*h,1+rnd()*2.2,1+rnd()*2.2); }
  ctx.lineWidth=1.2;
  for(let i=0;i<Math.round(w*h/9000*amount);i++){ const fx=x+rnd()*w,fy=y+rnd()*h,a=rnd()*TAU,l=6+rnd()*18; ctx.strokeStyle=dark?`rgba(255,255,255,${.03+rnd()*.04})`:`rgba(90,60,35,${.04+rnd()*.05})`; ctx.beginPath(); ctx.moveTo(fx,fy); ctx.quadraticCurveTo(fx+Math.cos(a+.6)*l/2,fy+Math.sin(a+.6)*l/2,fx+Math.cos(a)*l,fy+Math.sin(a)*l); ctx.stroke(); }
  ctx.restore();
}

/** A soft vignette at the edges of a box (old prints, velvet, film). */
export function vignette(ctx,x,y,w,h,strength=.35,color='0,0,0'){
  const g=ctx.createRadialGradient(x+w/2,y+h/2,Math.min(w,h)*.35,x+w/2,y+h/2,Math.max(w,h)*.75);
  g.addColorStop(0,`rgba(${color},0)`); g.addColorStop(1,`rgba(${color},${strength})`); ctx.fillStyle=g; ctx.fillRect(x,y,w,h);
}

/**
 * Rubber-stamp ink: `draw` paints the stamp on a scratch canvas in `color`, then random specks are knocked out of it, as a real stamp
 * leaves uneven ink. The result is laid down rotated, slightly transparent. (x, y) is the centre; the scratch canvas is w × h.
 */
export function inked(ctx,x,y,w,h,{color='#3B3F8F',angle=0,alpha=.82,seed=3}={},draw){
  const doc = globalThis.document; if(!doc){ return; }
  const scale = Math.min(2, Math.max(.4, ctx.getTransform ? Math.abs(ctx.getTransform().a) : 1));
  const c=doc.createElement('canvas'); c.width=Math.ceil(w*scale); c.height=Math.ceil(h*scale);
  const s=c.getContext('2d'); if(!s) return; s.scale(scale,scale); s.fillStyle=color; s.strokeStyle=color; draw(s,w,h);
  s.globalCompositeOperation='destination-out'; const rnd=seeded(seed);
  for(let i=0;i<w*h/90;i++){ s.globalAlpha=.25+rnd()*.75; s.beginPath(); s.arc(rnd()*w,rnd()*h,rnd()*2.6,0,TAU); s.fill(); }
  for(let i=0;i<6;i++){ s.globalAlpha=.18; s.beginPath(); s.ellipse(rnd()*w,rnd()*h,20+rnd()*60,6+rnd()*18,rnd()*3,0,TAU); s.fill(); }
  ctx.save(); ctx.globalAlpha=alpha; ctx.translate(x,y); ctx.rotate(angle); ctx.drawImage(c,-w/2,-h/2,w,h); ctx.restore();
  c.width=c.height=0;
}

/** Drawn icons, so no design depends on a font having the glyph. */
export function star(ctx,cx,cy,r,color,points=5,inner=.45){ ctx.fillStyle=color; ctx.beginPath(); for(let i=0;i<points*2;i++){ const a=-Math.PI/2+i*Math.PI/points, rr=i%2?r*inner:r; ctx.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);} ctx.closePath(); ctx.fill(); }
export function sparkle(ctx,cx,cy,r,color){ ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(cx,cy-r); ctx.quadraticCurveTo(cx,cy,cx+r,cy); ctx.quadraticCurveTo(cx,cy,cx,cy+r); ctx.quadraticCurveTo(cx,cy,cx-r,cy); ctx.quadraticCurveTo(cx,cy,cx,cy-r); ctx.fill(); }
export function heartPath(ctx,cx,cy,s){ ctx.beginPath(); ctx.moveTo(cx,cy+s*.35); ctx.bezierCurveTo(cx-s*.55,cy-s*.05,cx-s*.45,cy-s*.6,cx,cy-s*.28); ctx.bezierCurveTo(cx+s*.45,cy-s*.6,cx+s*.55,cy-s*.05,cx,cy+s*.35); ctx.closePath(); }
export function plane(ctx,cx,cy,s,color,angle=0){ ctx.save(); ctx.translate(cx,cy); ctx.rotate(angle); ctx.scale(s/100,s/100); ctx.fillStyle=color; ctx.beginPath();
  ctx.moveTo(50,0); ctx.lineTo(10,-6); ctx.lineTo(-18,-44); ctx.lineTo(-30,-44); ctx.lineTo(-14,-6); ctx.lineTo(-38,-4); ctx.lineTo(-48,-18); ctx.lineTo(-56,-18); ctx.lineTo(-50,0);
  ctx.lineTo(-56,18); ctx.lineTo(-48,18); ctx.lineTo(-38,4); ctx.lineTo(-14,6); ctx.lineTo(-30,44); ctx.lineTo(-18,44); ctx.lineTo(10,6); ctx.closePath(); ctx.fill(); ctx.restore(); }

// A 5×7 pixel alphabet for the retro game strip: real pixels rather than a font pretending to be pixels.
const PIX = {
  A:'01110100011000111111100011000110001',B:'11110100011000111110100011000111110',C:'01110100011000010000100001000101110',D:'11110100011000110001100011000111110',
  E:'11111100001000011110100001000011111',F:'11111100001000011110100001000010000',G:'01110100011000010111100011000101111',H:'10001100011000111111100011000110001',
  I:'01110001000010000100001000010001110',J:'00111000100001000010000101001001100',K:'10001100101010011000101001001010001',L:'10000100001000010000100001000011111',
  M:'10001110111010110101100011000110001',N:'10001110011010110011100011000110001',O:'01110100011000110001100011000101110',P:'11110100011000111110100001000010000',
  Q:'01110100011000110001101011001001101',R:'11110100011000111110101001001010001',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',
  U:'10001100011000110001100011000101110',V:'10001100011000110001100010101000100',W:'10001100011000110101101011010101010',X:'10001100010101000100010101000110001',
  Y:'10001100010101000100001000010000100',Z:'11111000010001000100010001000011111','0':'01110100011001110101110011000101110','1':'00100011000010000100001000010001110',
  '2':'01110100010000100010001000100011111','3':'11111000100010000010000011000101110','4':'00010001100101010010111110001000010','5':'11111100001111000001000011000101110',
  '6':'00110010001000011110100011000101110','7':'11111000010001000100010000100001000','8':'01110100011000101110100011000101110','9':'01110100011000101111000010001001100',
  ' ':'00000000000000000000000000000000000','.':'00000000000000000000000000110001100',':':'00000011000110000000011000110000000','_':'00000000000000000000000000000011111',
  '-':'00000000000000011111000000000000000','×':'00000100010101000100010101000100000','!':'00100001000010000100001000000000100','/':'00001000010001000100010001000010000'
};
/** Pixel text: `px` is the size of one pixel. Characters outside the alphabet are skipped. Returns the width drawn. */
export function pixelText(ctx,value,x,y,px,color,align='left'){
  const s=String(value).toUpperCase(), w=s.length*6*px-px; let cx = align==='center'?x-w/2:align==='right'?x-w:x;
  ctx.fillStyle=color;
  for(const ch of s){ const m=PIX[ch]; if(m) for(let i=0;i<35;i++) if(m[i]==='1') ctx.fillRect(cx+(i%5)*px,y+Math.floor(i/5)*px,px,px); cx+=6*px; }
  return w;
}
export const pixelWidth=(value,px)=>String(value).length*6*px-px;
export function pixelHeart(ctx,x,y,px,color){ const m=['0110110','1111111','1111111','0111110','0011100','0001000']; ctx.fillStyle=color; m.forEach((r,j)=>[...r].forEach((b,i)=>{ if(b==='1') ctx.fillRect(x+i*px,y+j*px,px,px); })); }
