import {describe,it,expect} from 'vitest';
import {stripModel,stripDraft,reconcileStrip} from '../../src/lib/strip-draft.js';
import {stripRenderer} from '../../src/lib/strip-renderer.js';
import {STRIP_LAYOUTS} from '../../src/lib/strip-layouts.js';
import {LIMITS} from '../../shared/limits';
const shot=(id:string)=>({id,url:'data:'+id});
const draft=(count=3)=>({shots:Array.from({length:count},(_,i)=>shot(String(i))),stripCount:count,stripLayout:'',frame:'strip-film',name:'林 தமிழ்',message:'Native caption',look:'none',onPhoto:false});
describe('non-destructive strip model',()=>{
 it('keeps exact IDs/order and caption through every count, real layout and all paper changes',()=>{
  const d=draft(6),m=stripModel(d);const originals=[...d.shots];
  for(const l of STRIP_LAYOUTS){m.count(l.count,originals.slice(0,l.count).map(s=>s.id));m.set('stripLayout',l.id);expect(d.stripLayout).toBe(l.id);expect(d.message).toBe('Native caption');m.undo();m.undo();expect(d.shots).toEqual(originals);}
  for(const paper of ['cream','maroon','soft','accent','white','black','blush','sage','navy','gold','film']){m.set('frame','strip-'+paper);expect(d.shots).toEqual(originals);}
 });
 it('requires explicit retained selection, preserves the order chosen from originals and puts other sources aside',()=>{
  const d=draft(4),m=stripModel(d);expect(m.count(2)).toBe(false);expect(d.shots).toHaveLength(4);expect(()=>m.count(2,['0','0'])).toThrow();m.count(2,['0','2']);expect(d.shots.map(s=>s.id)).toEqual(['0','2']);expect(m.edit.aside.map((s:any)=>s.id)).toEqual(['1','3']);m.undo();expect(d.shots.map(s=>s.id)).toEqual(['0','1','2','3']);
 });
 it('increases with empty cells, retakes one source only, reorders/undoes and puts back without recreating sources',()=>{
  const d=draft(2),m=stripModel(d),first=d.shots[0];m.count(3);expect(m.edit.slots[2]).toBeNull();m.replace(1,'new');expect(d.shots[0]).toBe(first);expect(m.edit.aside[0].id).toBe('1');const replacement=d.shots[1];m.move(1,-1);expect(d.shots[0]).toBe(replacement);m.undo();expect(d.shots[0]).toBe(first);m.remove(1);expect(m.complete).toBe(false);expect(m.putBack('1')).toBe(true);expect(d.shots[1].id).toBe('1');expect(d.message).toBe('Native caption');
 });
 it('keeps removal reversible and limits put-back to package capacity, including single-cell strips',()=>{
  const d=draft(1),m=stripModel(d,1);m.replace(0,'replacement');expect(m.putBack('0')).toBe(false);m.removeAside('0');m.undo();expect(m.edit.aside[0].id).toBe('0');m.undo();expect(d.shots[0].id).toBe('0');expect(d.stripCount).toBe(1);expect(d.frame).toBe('strip-film');expect(()=>m.count(2)).toThrow('invalid_count');
 });
 it('drops only empty cells during partial capture count changes, keeping active IDs and set-aside photos',()=>{
  const d=draft(2),m=stripModel(d);m.count(4);d.stripCount=3;reconcileStrip(d);expect(m.edit.slots).toHaveLength(3);expect(d.shots.map(s=>s.id)).toEqual(['0','1']);m.count(2);m.undo();expect(m.edit.slots).toHaveLength(3);
 });
 it('reconciles a partial camera fill into the empty cell and keeps set-aside/history across mounted sessions',()=>{
  const d=draft(3),m=stripModel(d);m.remove(1);d.shots.push(shot('captured'));reconcileStrip(d);expect(m.edit.slots.map((s:any)=>s?.id)).toEqual(['0','captured','2']);expect(stripDraft(d)).toBe(m.edit);expect(m.edit.aside[0].id).toBe('1');
 });
});
const deferred=()=>{let resolve!:(v:any)=>void;const promise=new Promise<any>(r=>resolve=r);return{promise,resolve};};
describe('latest strip rendering',()=>{
 it('renders an immutable event/source snapshot while decoding is pending',async()=>{
  const loaded=deferred(),states:any[]=[],drawn:any[]=[],decoded:string[]=[];
  const event={couple:{first:'Original',second:'Names'},name:'Original event',theme:{ink:'#123456'}};
  const source=shot('original');
  const r=stripRenderer({ready:async()=>{},decode:(url:string)=>{decoded.push(url);return loaded.promise;},draw:(args:any)=>{drawn.push(args);return{width:args.width,height:100};},encode:async()=>new Blob(['jpeg']),onPreview:()=>{},onState:(state:any)=>states.push(state)});
  r.request({shots:[source],event,frame:'strip-pos-udara-v1',layout:'1',final:true});
  event.couple.first='Later';event.theme.ink='#FFFFFF';event.name='Changed';source.url='data:later';
  loaded.resolve({width:100,height:100});await new Promise(resolve=>setTimeout(resolve,10));
  expect(drawn).toHaveLength(2);
  expect(decoded).toEqual(['data:original']);
  expect(drawn[0].event).toEqual({couple:{first:'Original',second:'Names'},name:'Original event',theme:{ink:'#123456'}});
  expect(states.at(-1).state).toBe('ready');r.dispose();
 });
 it.each(['throw','empty','large'])('releases final canvas after %s encoding failure and recovers using cached sources',async failure=>{
  const states:any[]=[],canvases:any[]=[];let attempts=0,decodes=0;
  const r=stripRenderer({ready:async()=>{},decode:async()=>{decodes++;return{width:100,height:100};},draw:(args:any)=>{const c={width:args.width,height:100};canvases.push(c);return c;},encode:async()=>{
   if(++attempts===1){if(failure==='throw')throw Error('encode_failed');return failure==='empty'?new Blob([]):new Blob([new Uint8Array(LIMITS.imageBytes+1)]);}
   return new Blob(['valid']);
  },onPreview:()=>{},onState:(s:any)=>states.push(s)});
  const options={shots:[shot('source')],event:{},frame:'strip-pos-udara-v1',layout:'1',final:true};
  r.request(options);await new Promise(resolve=>setTimeout(resolve,10));
  expect(states.at(-1).state).toBe('failed');expect(states.at(-1).blob).toBeNull();
  expect(canvases[1]).toEqual({width:0,height:0});
  r.request(options);await new Promise(resolve=>setTimeout(resolve,10));
  expect(states.at(-1).state).toBe('ready');expect(decodes).toBe(1);
  expect(canvases[3]).toEqual({width:0,height:0});r.dispose();
 });
 it('refuses empty final strips and ignores all requests after disposal',async()=>{
  const states:any[]=[];let decodes=0;
  const r=stripRenderer({ready:async()=>{},decode:async()=>{decodes++;return{};},draw:()=>{throw Error('must not draw');},onPreview:()=>{},onState:(s:any)=>states.push(s)});
  const options={shots:[],event:{},frame:'strip-pos-udara-v1',layout:'1',final:true};
  r.request(options);await new Promise(resolve=>setTimeout(resolve,10));
  expect(states.at(-1).error.message).toBe('incomplete_strip');expect(decodes).toBe(0);
  r.dispose();const count=states.length;expect(r.request(options)).toBeNull();
  await Promise.resolve();expect(states).toHaveLength(count);
 });
 it('coalesces superseded work, caches decodes and only encodes the latest review result',async()=>{
  const loaded=deferred(),states:any[]=[],drawn:any[]=[],decoded:string[]=[],encoded:any[]=[];
  const r=stripRenderer({ready:async()=>{},decode:async(src:string)=>{decoded.push(src);return loaded.promise;},draw:(a:any)=>{drawn.push(a);return {width:a.width,height:100};},encode:async(c:any)=>{encoded.push(c);return new Blob(['final']);},onPreview:()=>{},onState:(s:any)=>states.push(s)});
  const options={shots:[shot('one')],event:{},frame:'strip-film',layout:'1',look:'none',final:false};r.request(options);await Promise.resolve();r.request({...options,frame:'strip-sage'});r.request({...options,frame:'strip-black',final:true});loaded.resolve({width:100,height:100});await new Promise(resolve=>setTimeout(resolve,20));expect(decoded).toEqual(['data:one']);expect(drawn.every(x=>x.tone==='strip-black')).toBe(true);expect(encoded).toHaveLength(1);expect(states.at(-1).state).toBe('ready');r.dispose();
 });
 it('rejects a stale final encoding, reports failures truthfully, retries decoding and ignores disposed callbacks',async()=>{
  const gate=deferred(),states:any[]=[],draw=()=>({width:1,height:1});let attempts=0;
  const r=stripRenderer({ready:async()=>{},decode:async()=>{if(++attempts===1)throw new Error('bad_source');return {width:1,height:1};},draw,encode:()=>gate.promise,onPreview:()=>{},onState:(s:any)=>states.push(s)});
  const options={shots:[shot('1')],event:{},frame:'strip-film',layout:'1',final:true};r.request(options);await new Promise(resolve=>setTimeout(resolve,10));expect(states.at(-1).state).toBe('failed');r.request(options);await new Promise(resolve=>setTimeout(resolve,10));r.request({...options,final:false});gate.resolve(new Blob(['old']));await new Promise(resolve=>setTimeout(resolve,10));expect(states.filter(s=>s.state==='ready')).toHaveLength(0);expect(states.at(-1).state).toBe('preview');r.dispose();const before=states.length;await new Promise(resolve=>setTimeout(resolve,10));expect(states).toHaveLength(before);
 });
});
