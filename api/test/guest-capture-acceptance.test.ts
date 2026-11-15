import{describe,it,expect}from'vitest';
import{demoVariantOf,matchesDemoVariant}from'../../src/lib/demo-context.js';
import{createOutbox}from'../../src/lib/outbox.js';
describe('capture acceptance boundaries',()=>{
 it.each(['baju-melayu-dress','chinese','indian'])('does not adopt a retired %s draft or retry into the active pack',async variant=>{
 const rows=new Map<string,any>(),box=createOutbox({put:async (e:any)=>{rows.set(e.clientId,e);},all:async()=>[...rows.values()],remove:async (id:string)=>{rows.delete(id);}});
 const entry={slug:'demo',clientId:'historical-'+variant,createdAt:Date.now(),memory:{demoVariant:variant,type:'message',name:'Guest',message:'Native 林 தமிழ்'}};await box.add(entry);
 expect(demoVariantOf(entry)).toBe(variant);expect(matchesDemoVariant(entry,'suit-dress')).toBe(false);let sent=0;await box.flush('demo',async()=>{sent++;return{id:'bad',status:'approved',local:true};},{accept:(e:any)=>matchesDemoVariant(e,'suit-dress')});expect(sent).toBe(0);expect(rows.get(entry.clientId).memory.demoVariant).toBe(variant);
 });
 it('retains confirmed receipt and once-only identity if device receipt persistence fails',async()=>{
 const rows=new Map<string,any>(),box=createOutbox({put:async (e:any)=>{if(e.receipt)throw Error('quota');rows.set(e.clientId,e);},all:async()=>[...rows.values()],remove:async (id:string)=>{rows.delete(id);}});
 const entry={slug:'isolated',clientId:'confirmed-but-not-recorded',createdAt:Date.now(),memory:{type:'message',name:'Guest',message:'Native 林 தமிழ்'}};let sends=0;const send=async()=>{sends++;return{id:'actual-confirmed',status:'pending',private:false};};
 const first=await box.deliver(entry,send);expect(first).toMatchObject({state:'received',storageError:true,persisted:false,receipt:{id:'actual-confirmed',status:'pending'}});expect((await box.deliver(entry,send)).state).toBe('received');expect(sends).toBe(1);
 });
});
