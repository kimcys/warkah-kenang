import { describe, expect, it } from 'vitest';
import { DESIGNED_STRIP_IDS, STARTER_STRIP_IDS, STRIP_DESIGNS, LEGACY_STRIP_IDS, proposeStripAdoption } from '../../src/lib/strip-catalog.js';
import EN from '../../src/lib/i18n-en.js';
import more from '../../src/lib/strip-art.js?raw';
import { ART_SPECS } from '../../src/lib/strip-art.js';
import { stripDesignGeometry, stripIdentity, stripTextLines } from '../../src/lib/strip-designs.js';
import { STRIP_LAYOUTS } from '../../src/lib/strip-layouts.js';
import { FRAME_IDS, DEFAULT_FRAMES, NEW_EVENT_FRAMES, framesFor } from '../../src/lib/frame-list.js';
import { createSettingsAutosave } from '../../src/lib/settings-editor.js';

describe('versioned designed-strip catalogue', () => {
  it('has thirty independent identities (eight starters), keeps legacy fallbacks and never enables a design over an owner list', () => {
    expect(DESIGNED_STRIP_IDS).toHaveLength(30);
    expect(new Set(DESIGNED_STRIP_IDS).size).toBe(30);
    expect(new Set(STRIP_DESIGNS.map(d => d.key)).size).toBe(30);
    expect(STARTER_STRIP_IDS).toHaveLength(8);
    expect(DESIGNED_STRIP_IDS.every(id => id.length <= 40 && FRAME_IDS.includes(id))).toBe(true);
    expect(LEGACY_STRIP_IDS.every(id => FRAME_IDS.includes(id))).toBe(true);
    expect(NEW_EVENT_FRAMES.filter(id => id.startsWith('strip'))).toEqual(STARTER_STRIP_IDS);
    expect(framesFor({})).toEqual(DEFAULT_FRAMES);
    expect(framesFor({ frameIds: ['custom','strip-film','none'] })).toEqual(['custom','strip-film','none']);
  });
  it('proposes an explicit replacement at the existing strip position, preserving non-strip order and custom overlay', () => {
    const old=['custom','strip-film','songket','strip-cream','none'];
    const before=structuredClone(old);
    expect(proposeStripAdoption(old,[DESIGNED_STRIP_IDS[3],DESIGNED_STRIP_IDS[0]])).toEqual(['custom',DESIGNED_STRIP_IDS[3],DESIGNED_STRIP_IDS[0],'songket','none']);
    expect(old).toEqual(before);
  });
  it('does not save while proposing/cancelling; failed explicit adoption retains saved values and retries only that field', async () => {
    const frames=['custom','strip-film','none']; let failed=true; const writes:any[]=[];
    const controller=createSettingsAutosave({initial:{frames,thanks:'Original'},write:async(key:string,value:any)=>{writes.push({key,value});if(key==='frames'&&failed)throw Error('offline');}});
    const proposal=proposeStripAdoption(frames);
    expect(writes).toHaveLength(0); expect(controller.field('frames').state.saved).toEqual(frames);
    controller.field('frames').edit(proposal); await controller.flush();
    expect(controller.field('frames').state.phase).toBe('error');expect(controller.field('frames').state.saved).toEqual(frames);
    expect(controller.field('frames').state.draft).toEqual(proposal);
    controller.field('thanks').edit('Changed');await controller.flush();failed=false;
    await controller.field('frames').retry();expect(controller.field('frames').state.saved).toEqual(proposal);
    expect(controller.field('thanks').state.saved).toBe('Changed');controller.dispose();
  });
  it('keeps every photo inside all 360 design/layout canvases with identical scaling geometry', () => {
    for(const d of STRIP_DESIGNS)for(const l of STRIP_LAYOUTS){
      const g=stripDesignGeometry(d.id,l.count,l.id,{couple:{first:'Nur Iman',second:'Faris'}});
      expect(g.cells).toHaveLength(l.count);expect(g.height).toBeLessThan(14000);
      for(const cell of g.cells){expect(cell.x).toBeGreaterThan(0);expect(cell.y).toBeGreaterThan(0);expect(cell.x+cell.w).toBeLessThan(1000);expect(cell.y+cell.h).toBeLessThan(g.height);}
    }
  });
  it('refuses empty, oversized and fractional photo counts instead of exporting missing or silently dropped cells', () => {
    for (const count of [0, -1, 7, 1.5, NaN, Infinity]) {
      expect(() => stripDesignGeometry(DESIGNED_STRIP_IDS[0], count, '3v')).toThrow('invalid_strip_count');
    }
  });
  it('wraps unbroken and native-script names and never supplies prototype identities or ceremony details', () => {
    const ctx={measureText:(s:string)=>({width:Array.from(s).length*10})};
    const value='林美玲தமிழ்மணமகள்'.repeat(4);
    const lines=stripTextLines(ctx,value,100);expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toBe(value);
    expect(stripIdentity({})).toEqual({names:'',date:'',event:'',hashtag:''});
    expect(stripIdentity({couple:{first:'林',second:'தமிழ்'},name:'Celebration'}).names).toBe('林 & தமிழ்');
  });
  it('names every strip in English and has English for every description and every word drawn on the new strips', () => {
    for (const d of STRIP_DESIGNS) {
      expect(d.name, d.id).toMatch(/^[A-Z][A-Za-z' -]+$/);
      expect((EN as Record<string,string>)[d.description], d.description).toBeTruthy();
    }
    const words = [...more.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map(m => m[1]);
    expect(words.length).toBeGreaterThan(40);
    for (const w of words) expect((EN as Record<string,string>)[w], w).toBeTruthy();
    for (const d of STRIP_DESIGNS) expect((ART_SPECS as Record<string, unknown>)[d.key], d.key).toBeTruthy();
  });
});
