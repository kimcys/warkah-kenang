import {describe,it,expect} from 'vitest';
import {captureGrid,captureSlots,activeCaptureCell} from '../../src/lib/capture-grid.js';
import {STRIP_DESIGNS} from '../../src/lib/strip-catalog.js';
import {stripDesignGeometry} from '../../src/lib/strip-designs.js';
import {STRIP_LAYOUTS} from '../../src/lib/strip-layouts.js';
describe('capture cells use exported strip geometry',()=>{
 for(const design of STRIP_DESIGNS)for(const layout of STRIP_LAYOUTS)it(`${design.id}/${layout.id}`,()=>{
  const event={couple:{first:'林',second:'தமிழ்'}},g=captureGrid(event,design.id,layout.count,layout.id),expected=stripDesignGeometry(design.id,layout.count,layout.id,event);
  expect(g.cells).toHaveLength(layout.count);
  g.cells.forEach((cell:any,i:number)=>{expect(cell.w*g.width/(cell.h*g.height)).toBeCloseTo(expected.cells[i].w/expected.cells[i].h,8);expect(cell.angle).toBe(expected.cells[i].angle||0);expect(cell.x).toBeGreaterThanOrEqual(0);expect(cell.y).toBeGreaterThanOrEqual(0);});
 });
 it('keeps empty slots and targets a retake without changing source identity',()=>{
  const a={id:'a',url:'a'},b={id:'b',url:'b'},draft={shots:[a,b],stripEdit:{slots:[b,null,a]}};
  const slots=captureSlots(draft,4);expect(slots).toEqual([b,null,a,null]);expect(activeCaptureCell(slots)).toBe(1);expect(activeCaptureCell(slots,2)).toBe(2);expect(slots[2]).toBe(a);expect(draft.shots).toEqual([a,b]);
 });
 it('uses captured sources before an editor exists and marks a completed grid',()=>{const a={id:'a'};expect(captureSlots({shots:[a]},2)).toEqual([a,null]);expect(activeCaptureCell([a,a])).toBe(-1);});
});
