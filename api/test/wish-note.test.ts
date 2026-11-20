import{describe,it,expect}from'vitest';
import{WISH_TONES,wishTone,WISH_SEAL_URL}from'../../src/lib/wish-note.js';
import{fullTextLines}from'../../src/lib/text-lines.js';
describe('handmade wish stationery compatibility',()=>{
 it('retains all current and historical paper tones and uses the guest landing seal',()=>{expect(Object.keys(WISH_TONES)).toEqual(['cream','maroon','taupe','night','sage','rose']);expect(wishTone('night')).toBe('night');expect(wishTone('unknown')).toBe('cream');expect(WISH_SEAL_URL).toBe('/brand/seal-w.webp');});
 it.each(['林家祝福新婚快乐永结同心'.repeat(30),'இனிய திருமண நல்வாழ்த்துக்கள் '.repeat(20),'A'.repeat(400)])('wraps all of a long native/unspaced wish without truncation',message=>{const ctx={measureText:(text:string)=>({width:[...text].length*10})};const lines=fullTextLines(ctx,message,120);expect(lines.join('').replace(/\s/g,'')).toBe(message.replace(/\s/g,''));expect(lines.every((line:string)=>[...line].length<=15)).toBe(true);});
 it('keeps deliberate blank lines in wishes',()=>{const ctx={measureText:(text:string)=>({width:text.length*10})};expect(fullTextLines(ctx,'First\n\nLast',200)).toEqual(['First','','Last']);});
});
