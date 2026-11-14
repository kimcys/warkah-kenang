import {describe,it,expect} from "vitest";
import {marketingMotion} from "../../src/lib/marketing-motion.js";
function element(id="section"){
 const animations:any[]=[];
 return {id,dataset:{} as Record<string,string>,animations,animate(frames:any,options:any){let finish:()=>void=()=>{};const value={frames,options,cancelled:false,finished:new Promise<void>(r=>finish=r),cancel(){value.cancelled=true;},finish(){finish();}};animations.push(value);return value;}};
}
describe("restrained marketing motion",()=>{
 it("reveals a section once across observer callbacks and language remounts, without hiding content",()=>{
  let callback:any,disconnected=false;const seen=new Set(),node=element(),observer={observe(){},unobserve(){},disconnect(){disconnected=true;}};
  const motion=marketingMotion({seen,reduced:()=>false,hidden:()=>false,makeObserver:cb=>{callback=cb;return observer;}});
  motion.observe([node]);expect(node.dataset).toEqual({});callback([{target:node,isIntersecting:true}]);callback([{target:node,isIntersecting:true}]);
  expect(node.animations).toHaveLength(1);expect(node.animations[0].options.duration).toBe(280);
  motion.dispose();expect(disconnected).toBe(true);expect(node.animations[0].cancelled).toBe(true);
  const translated=element();const next=marketingMotion({seen,reduced:()=>false,hidden:()=>false,makeObserver:()=>observer});next.observe([translated]);expect(translated.animations).toHaveLength(0);next.dispose();
 });
 it("cancels superseded transitions and ignores late completion from the previous animation",async()=>{
  const node=element(),motion=marketingMotion({reduced:()=>false,hidden:()=>false});
  motion.change(node);motion.change(node);expect(node.animations[0].cancelled).toBe(true);
  node.animations[0].finish();await Promise.resolve();motion.cancel(node);expect(node.animations[1].cancelled).toBe(true);motion.dispose();
 });
 it("honors reduced motion, hidden documents and disposal without adding a competing preference",()=>{
  let reduced=false,hidden=false;const node=element(),motion=marketingMotion({reduced:()=>reduced,hidden:()=>hidden});
  motion.change(node);reduced=true;motion.change(node);expect(node.animations).toHaveLength(1);expect(node.animations[0].cancelled).toBe(true);
  reduced=false;hidden=true;motion.change(node);expect(node.animations).toHaveLength(1);
  hidden=false;motion.dispose();motion.change(node);expect(node.animations).toHaveLength(1);
 });
 it("keeps sections readable when reduced motion or observer support is unavailable",()=>{
  for(const reduced of[false,true]){const node=element(),motion=marketingMotion({seen:new Set(),reduced:()=>reduced,hidden:()=>false,makeObserver:()=>null});motion.observe([node]);expect(node.dataset.marketingReveal).toBe("done");expect(node.animations).toHaveLength(0);motion.dispose();}
 });
});
