// Reading duration is presentation only; never patches a couple's saved interval.
export function captionPages(text,limit=110){
 const value=String(text||''),chars=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(value),x=>x.segment):Array.from(value),pages=[];let page='',count=0;
 for(const char of chars){page+=char;count++;if(count>=limit&&(/[\s。！？.!?]/u.test(char)||count>=limit+20)){pages.push(page);page='';count=0;}}
 if(page)pages.push(page);return pages.length?pages:[''];
}
export function venueDwell({seconds=7,pages=1,type='photo',duration=0,fallbackDuration=0,highlight=false}){
 const clip=['video','boomerang'].includes(type);
 return Math.max(seconds,pages*5,highlight?11:0,clip?(Number.isFinite(duration)&&duration>0?duration:(fallbackDuration>0?fallbackDuration:type==='video'?15:9)):0);
}
export const venuePublic = list => list.filter(m=>!m.private&&!m.waiting&&(!m.status||m.status==='approved'));
