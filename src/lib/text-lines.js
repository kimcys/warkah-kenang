// Grapheme wrapping preserves explicit newlines and long unspaced native-script captions.
export function fullTextLines(ctx,text,width){
 const segments=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
 return String(text||'').split('\n').flatMap(paragraph=>{
  const lines=[];let line='';
  for(const token of paragraph.match(/\S+\s*|\s+/gu)||[]){
   if(ctx.measureText(token).width<=width){if(line&&ctx.measureText(line+token).width>width){lines.push(line);line='';}line+=token;}
   else for(const char of segments?Array.from(segments.segment(token),x=>x.segment):Array.from(token)){if(line&&ctx.measureText(line+char).width>width){lines.push(line);line='';}line+=char;}
  }
  lines.push(line);return lines;
 });
}
