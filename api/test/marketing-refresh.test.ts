import { describe, it, expect } from "vitest";
import { MARKETING_FORMATS, VENUE_LAYOUTS, VENUE_SECONDS, captionExcerpt, nextSample, canPlayVenue } from "../../src/lib/marketing-demo.js";
import EN from "../../src/lib/i18n-en.js";
import home from "../../src/screens/home-v2.js?raw";
import sections from "../../src/lib/marketing-sections.js?raw";
import experience from "../../src/lib/marketing-experience.js?raw";

describe("homepage product demonstrations", () => {
  it("keeps a short complete caption and identifies long excerpts without changing the original", () => {
    const native="Senyuman bahagia 林 தமிழ்";
    expect(captionExcerpt(native)).toEqual({text:native,excerpt:false});
    const long="A caption with several words ".repeat(12), shown=captionExcerpt(long,70);
    expect(shown.excerpt).toBe(true);expect(shown.text.endsWith("…")).toBe(true);
    expect(shown.text.length).toBeLessThanOrEqual(71);expect(long.length).toBeGreaterThan(300);
    expect(captionExcerpt(null)).toEqual({text:"",excerpt:false});
  });
  it("uses canonical formats and real venue choices without inventing playable samples", () => {
    expect(MARKETING_FORMATS.map(([id])=>id)).toEqual(["photo","strip","boomerang","video","message","voice"]);
    expect(VENUE_LAYOUTS.map(([id])=>id)).toEqual(["satu","meja","galeri"]);
    expect(VENUE_SECONDS).toEqual([5,7,10,15]);
    expect(nextSample(0,-1,3)).toBe(2);expect(nextSample(2,1,3)).toBe(0);
  });
  it("requires explicit visible playback and stops when its surface, page or viewer hides it", () => {
    const state={playing:true,visible:true,hidden:false,mobile:false,panel:"wall",viewerOpen:false};
    expect(canPlayVenue(state)).toBe(true);
    for(const change of [{playing:false},{visible:false},{hidden:true},{viewerOpen:true},{mobile:true}])expect(canPlayVenue({...state,...change})).toBe(false);
    expect(canPlayVenue({...state,mobile:true,panel:"tv"})).toBe(true);
  });
  it("provides English copy for the refreshed homepage and all six formats", () => {
    const missing=[...`${home}\n${sections}\n${experience}`.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)].map(m=>m[1]).filter(k=>k.length>1&&!(k in EN));
    expect([...new Set(missing)]).toEqual([]);
    for(const [,label]of MARKETING_FORMATS)expect(Object.prototype.hasOwnProperty.call(EN,label)).toBe(true);
  });
});
