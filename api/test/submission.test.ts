import {it,expect,describe} from 'vitest';
import {createOutbox,OUTBOX_TTL_MS} from '../../src/lib/outbox.js';
import {newSubmissionCopy,receiptCopy,claimCeremony,privateCapability} from '../../src/lib/submission-contract.js';
import {createRouterStore} from '../../src/lib/router-store.js';
import EN from '../../src/lib/i18n-en.js';
const entry=(id=crypto.randomUUID(),slug='one')=>({clientId:id,slug,setupTest:true,memory:{type:'video',clientId:id,name:'林 தமிழ்',message:'caption',captions:'subtitles',private:true,frame:'polaroid',presentation:{v:1,identity:{names:'Names'}},consent:{version:'2026-11:tick'}},blob:new Blob(['clip'],{type:'video/webm'})});
const adapter=()=>{const rows=new Map<string,any>();return{put:async(e:any)=>{rows.set(e.clientId,e);},all:async()=>[...rows.values()],remove:async(id:string)=>{rows.delete(id);},rows};};
const receipt={id:'received',status:'approved',private:true};
describe('submission snapshots and audience',()=>{
 it('clones a new intentional submission without changing the old ID, caption, privacy, metadata or setup identity',()=>{
  const original=entry(),copy=newSubmissionCopy(original);expect(copy.clientId).not.toBe(original.clientId);copy.memory.message='edited';copy.memory.presentation.identity.names='New';expect(original.memory.message).toBe('caption');expect(original.memory.presentation.identity.names).toBe('Names');expect(copy.setupTest).toBe(true);expect(copy.memory.private).toBe(true);expect(copy.blob).toBe(original.blob);
 });
 it('snapshots synchronously before transport and keeps immutable consent/private/captions through retries with broken storage',async()=>{
  const e=entry(),box=createOutbox(null);let calls=0;const send=async(s:any)=>{calls++;expect(s.memory.message).toBe('caption');expect(s.memory.captions).toBe('subtitles');expect(s.memory.consent.version).toBe('2026-11:tick');throw new TypeError('offline');};
  const pending=box.deliver(e,send);e.memory.message='changed immediately';e.memory.captions='also edited';const first=await pending;expect(first.persisted).toBe(false);expect(first.state).toBe('queued');await box.deliver(e,send);expect(calls).toBe(2);
 });
 it('remembers accepted receipts in this visit when receipt persistence fails, without claiming durable storage or resending',async()=>{
  const a=adapter(),e=entry();let writes=0,calls=0;const box=createOutbox({...a,put:async(row:any)=>{if(++writes>1)throw new Error('full');await a.put(row);}});const send=async()=>{calls++;return receipt;};
  expect(await box.deliver(e,send)).toMatchObject({state:'received',persisted:false,storageError:true});expect(box.receipt(e.clientId,e.slug)).toEqual(receipt);expect(await box.deliver(e,send)).toMatchObject({state:'received',persisted:false});await box.flush(e.slug,send);expect(calls).toBe(1);expect((await box.list(e.slug))[0].receipt).toBeUndefined();
 });
 it('scopes overlapping transports to the event even when two events reuse a client ID',async()=>{
  const box=createOutbox(null),id=crypto.randomUUID();const outcomes=await Promise.all([box.deliver(entry(id,'one'),async (s:any)=>({...receipt,id:s.slug})),box.deliver(entry(id,'two'),async (s:any)=>({...receipt,id:s.slug}))]);expect(outcomes.map((o:any)=>o.receipt.id)).toEqual(['one','two']);
 });
 it('records one ceremony per event/client/valid receipt; invalid callbacks do not claim it',()=>{
  const seen=new Set();expect(claimCeremony(seen,'one','id',{id:'x'})).toBe(false);expect(claimCeremony(seen,'one','id',receipt)).toBe(true);expect(claimCeremony(seen,'one','id',receipt)).toBe(false);expect(claimCeremony(seen,'two','id',receipt)).toBe(true);
 });
 it.each([{...receipt,private:false},{...receipt,status:'pending',private:false},{...receipt,status:'rejected',private:false},{...receipt,eventClosed:true,private:false},{...receipt,local:true},receipt])('derives translated receipt visibility without implying public publication: %j',(r:any)=>{
  const copy=receiptCopy(r);expect((EN as Record<string,string>)[copy.title]).toBeTruthy();expect((EN as Record<string,string>)[copy.body]).toBeTruthy();if(r.private||r.local||r.eventClosed||r.status!=='approved')expect(copy.state).not.toBe('published');
 });
 it('exposes private voice/video only for the actual API/demo backend and never the legacy fallback',async()=>{
  const store=createRouterStore({api:{mode:'api',loadEventConfig:async()=>({})},fallback:{mode:'firebase',loadEventConfig:async()=>null},demo:{mode:'demo'}});await store.loadEventConfig('real');expect(privateCapability(store,'real','voice')).toBe(true);expect(privateCapability(store,'demo','video')).toBe(true);expect(privateCapability(store,'old','voice')).toBe(false);expect(privateCapability(store,'real','photo')).toBe(false);
 });
});
