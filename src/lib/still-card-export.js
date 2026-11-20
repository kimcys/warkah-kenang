import {memoryPresentation} from './memory-presentation.js';
import {fontsReady} from './frames.js';
export function canExportStill(memory,event={}){const p=memoryPresentation(memory,event);return memory.type==='message'||(['photo','strip'].includes(memory.type)&&Boolean(memory.mediaUrl)&&(p.baked||p.frame==='none'));}
import {fullTextLines} from './text-lines.js';
export {fullTextLines} from './text-lines.js';
import {drawWishPaper,WISH_TONES,wishTone} from './wish-note.js';
export async function stillCardExport(memory,event={}){
 if(!canExportStill(memory,event))throw new Error('unsupported_still_card');
 await fontsReady();const p=memoryPresentation(memory,event),width=1080,pad=60;
 let image=null;if(memory.type!=='message'){const response=await fetch(memory.mediaUrl);if(!response.ok)throw new Error('media_download_failed');const blob=await response.blob();image=await createImageBitmap(blob);}
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const measure=(text,font)=>{ctx.font=font;return fullTextLines(ctx,text,width-pad*2);};
 const title=measure(p.snapshot.identity.names,'500 48px Jost, sans-serif'),context=measure([p.snapshot.identity.event,p.snapshot.identity.date].filter(Boolean).join(' · '),'400 30px Jost, sans-serif');
 const sender=measure(memory.name||'','500 34px Jost, sans-serif'),caption=measure(memory.message||'','400 36px Jost, sans-serif');
 const imageHeight=image?Math.round(image.height*960/image.width):0;
 canvas.width=width;canvas.height=pad*2+title.length*62+context.length*44+sender.length*48+caption.length*52+imageHeight+80;
 if(memory.type==='message')canvas.height=Math.max(1350,canvas.height+320);
 if(canvas.height>16000){image?.close();throw new Error('still_card_too_large');}
 if(memory.type==='message'){
  ctx.fillStyle='#FBF7F0';ctx.fillRect(0,0,width,canvas.height);await drawWishPaper(ctx,{x:24,y:20,width:width-48,height:canvas.height-40,tone:memory.frame});ctx.fillStyle=WISH_TONES[wishTone(memory.frame)].ink;let y=320;
  const drawNote=(lines,font,lh)=>{ctx.font=font;ctx.textAlign='center';ctx.textBaseline='top';for(const line of lines){ctx.fillText(line,width/2,y);y+=lh;}};
  drawNote(title,'500 48px Jost, sans-serif',62);drawNote(context,'400 30px Jost, sans-serif',44);y+=48;drawNote(caption,'400 36px Jost, sans-serif',52);y+=48;drawNote(sender,'500 34px Jost, sans-serif',48);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('still_encode_failed')),'image/png'));return{blob,width:canvas.width,height:canvas.height,lines:{title,context,sender,caption}};
 }
 const tone=memory.type==='message'?memory.frame:'cream',dark=['maroon','night'].includes(tone);ctx.fillStyle=tone==='maroon'?p.snapshot.style.ink:tone==='night'?'#241C18':tone==='taupe'?p.snapshot.style.soft:'#FBF7F0';ctx.fillRect(0,0,width,canvas.height);ctx.fillStyle=dark?'#FBF7F0':p.snapshot.style.ink;let y=pad;
 const draw=(lines,font,lineHeight)=>{ctx.font=font;ctx.textBaseline='top';for(const line of lines){ctx.fillText(line,pad,y);y+=lineHeight;}};
 draw(title,'500 48px Jost, sans-serif',62);draw(context,'400 30px Jost, sans-serif',44);y+=24;
 if(image){ctx.drawImage(image,pad,y,960,imageHeight);image.close();y+=imageHeight+24;}
 draw(sender,'500 34px Jost, sans-serif',48);draw(caption,'400 36px Jost, sans-serif',52);
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('still_encode_failed')),'image/png'));
 return{blob,width:canvas.width,height:canvas.height,lines:{title,context,sender,caption}};
}
