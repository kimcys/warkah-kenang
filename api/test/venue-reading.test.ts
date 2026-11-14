import{describe,it,expect}from'vitest';
import{captionPages,venueDwell,venuePublic}from'../../src/lib/venue-reading.js';
import{fullTextLines,canExportStill}from'../../src/lib/still-card-export.js';
describe('venue reading without changing saved settings',()=>{
 it('preserves the full caption including newlines and unspaced native text',()=>{const text='林தமிழ்\nCaption '.repeat(40);const pages=captionPages(text);expect(pages.join('')).toBe(text);expect(pages.every((s:string)=>Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s)).length<=131)).toBe(true);});
 it.each([5,7,10,15])('holds %s seconds or longer until all pages are read',seconds=>{expect(venueDwell({seconds,pages:4})).toBe(20);expect(venueDwell({seconds,pages:1})).toBe(Math.max(5,seconds));});
 it('waits for measured clips separately from reading and saved interval',()=>{expect(venueDwell({seconds:5,pages:1,type:'video',duration:15})).toBe(15);expect(venueDwell({seconds:7,pages:4,type:'video',duration:12})).toBe(20);expect(venueDwell({seconds:5,type:'boomerang',duration:Infinity})).toBe(9);expect(venueDwell({seconds:5,type:'video',duration:Infinity,fallbackDuration:15})).toBe(15);});
 it('keeps complete emoji graphemes on each page',()=>{expect(captionPages('👨‍👩‍👧‍👦'.repeat(150),1).every((s:string)=>s.endsWith('👨‍👩‍👧‍👦'))).toBe(true);});
 it('never exposes private, pending, hidden or local receipts to the room',()=>{expect(venuePublic([{id:'a',status:'approved'},{id:'b',private:true,status:'approved'},{id:'c',status:'pending'},{id:'d',status:'rejected'},{id:'e',waiting:true}]).map((m:any)=>m.id)).toEqual(['a']);});
});
describe('full caption generated still export',()=>{
 const ctx={measureText:(s:string)=>({width:Array.from(s).length*10})};
 it('wraps every character and explicit newline without slicing the caption',()=>{const text='林தமிழ்'.repeat(30)+'\nA final line';const lines=fullTextLines(ctx,text,100);expect(lines.join('')).toBe(text.replaceAll('\n',''));expect(lines.every((s:string)=>Array.from(s).length<=10)).toBe(true);});
 it('keeps blank paragraphs and never splits emoji graphemes',()=>{expect(fullTextLines(ctx,'a\n\nb',100)).toEqual(['a','','b']);expect(fullTextLines(ctx,'👨‍👩‍👧‍👦👨‍👩‍👧‍👦',10)).toEqual(['👨‍👩‍👧‍👦','👨‍👩‍👧‍👦']);});
 it('supports composited stills/wishes and refuses clips or raw historical frames',()=>{expect(canExportStill({type:'photo',mediaUrl:'/a'})).toBe(true);expect(canExportStill({type:'strip',mediaUrl:'/a'})).toBe(true);expect(canExportStill({type:'message'})).toBe(true);expect(canExportStill({type:'video',mediaUrl:'/a'})).toBe(false);expect(canExportStill({type:'photo',sample:true,frame:'custom',mediaUrl:'/a'})).toBe(false);});
});
