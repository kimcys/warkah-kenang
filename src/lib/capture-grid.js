import { stripDesign } from './strip-catalog.js';
import { stripDesignGeometry } from './strip-designs.js';
import { stripStyle } from './strip-styles.js';
import { layoutFor, stripGeometry } from './strip-layouts.js';

/** The same photo rectangles/crops as export, normalized to the capture grid (paper header/footer excluded). */
export function captureGrid(event, frame, count, layout) {
  const selected=layoutFor(count,layout);
  const style=stripStyle(frame,event?.theme);
  const cells=stripDesign(frame)
    ? stripDesignGeometry(frame,count,selected.id,event).cells
    : stripGeometry(selected,{width:1000,pad:style.holes?96:56,gap:24}).cells;
  const left=Math.min(...cells.map(c=>c.x)),top=Math.min(...cells.map(c=>c.y));
  const width=Math.max(...cells.map(c=>c.x+c.w))-left,height=Math.max(...cells.map(c=>c.y+c.h))-top;
  return {width,height,layout:selected.id,cells:cells.map(c=>({x:(c.x-left)/width,y:(c.y-top)/height,w:c.w/width,h:c.h/height,angle:c.angle||0}))};
}
export function captureSlots(draft,count) {
  return Array.from({length:count},(_,i)=>draft.stripEdit?.slots?.[i] ?? (draft.stripEdit?null:draft.shots[i]) ?? null);
}
/** @param {Array<unknown>} slots @param {number|null} [target] */
export function activeCaptureCell(slots,target=null) {
  return Number.isInteger(target)&&target>=0&&target<slots.length?target:slots.findIndex(s=>!s);
}
