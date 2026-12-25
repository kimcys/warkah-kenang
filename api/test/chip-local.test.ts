import {env} from 'cloudflare:test';
import {describe,it,expect} from 'vitest';
import {createApp} from '../src/index';
import {harness,uniq} from './helpers';
import {localChipTest} from '../src/lib/payments/local-test';
import {providerFromEnv} from '../src/lib/payments';
import {ChipProvider} from '../src/lib/payments/chip';
import type{PaymentProvider,VerifiedPayment,CheckoutInput}from'../src/lib/payments';
const REF='73ee0ad7-980c-4fb9-8c3c-47593039b9c0';
const local={...env,PAYMENT_MODE:'chip-test',CHIP_ALLOW_TEST:'true',PUBLIC_ORIGIN:'http://localhost:5193'};
async function setup(){
 const REF=crypto.randomUUID();
 const h=harness(),cookie=await h.signIn(`chip-${uniq()}@example.com`);
 const{wedding}=await h.json(await h.call('POST','/api/weddings',{partner1:'Sandbox',partner2:'Payment'},cookie));
 let input:CheckoutInput|undefined,calls=0;
 let verified:Partial<VerifiedPayment>={status:'paid',amountSen:7900,currency:'MYR',isTest:true};
 const provider:PaymentProvider={name:'chip',allowTest:true,createCheckout:async i=>{input=i;return{providerRef:REF,checkoutUrl:`https://gate.chip-in.asia/p/${REF}/`};},verifyWebhook:async()=>null,retrievePayment:async()=>{calls++;return{eventId:`chip:${REF}:${verified.status}`,orderId:input!.orderId,providerRef:REF,status:'paid',amountSen:7900,currency:'MYR',isTest:true,...verified};}};
 const app=createApp({payments:()=>provider,now:()=>h.clock.now});
 const call=(method:string,path:string,body?:unknown,who=cookie,settings=local)=>app.request('http://localhost:8793'+path,{method,headers:{Cookie:who,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})},settings);
 const r=await call('POST','/api/billing/checkout',{weddingId:wedding.id,package:'foto'});expect(r.status).toBe(201);const started=await r.json() as any;
 return{h,cookie,wedding,call,order:started.order,input:()=>input!,calls:()=>calls,set:(value:Partial<VerifiedPayment>)=>{verified=value;}};
}
describe('local-only CHIP test mode',()=>{
 it('requires loopback, explicit mode and test fulfilment',()=>{
  expect(localChipTest(local)).toBe(true);
  for(const change of[{PUBLIC_ORIGIN:'https://kenang.warkah.com.my'},{CHIP_ALLOW_TEST:''},{PAYMENT_MODE:'fake'},{PUBLIC_ORIGIN:'not a URL'}])expect(localChipTest({...local,...change})).toBe(false);
  expect(()=>providerFromEnv({...local,PUBLIC_ORIGIN:'https://kenang.warkah.com.my',CHIP_API_KEY:'test',CHIP_BRAND_ID:'brand'})).toThrow('payment_not_configured');
  expect(()=>providerFromEnv({...local,CHIP_API_KEY:'',CHIP_BRAND_ID:''})).toThrow('payment_not_configured');
 });
 it('creates RM79 checkout without an unreachable localhost callback, with a visible sandbox flag',async()=>{
  const s=await setup();expect(s.input().callbackUrl).toBeUndefined();expect(s.input().amountSen).toBe(7900);expect(s.input().successRedirect).toMatch(/^http:\/\/localhost:5193\/app\/billing\/success\?order=/);
  const res=await s.call('GET',`/api/billing/weddings/${s.wedding.id}`);const body=await res.json()as any;expect(body.payment).toMatchObject({online:true,testMode:true,provider:'chip'});
 });
 it('retrieves authoritative status, activates once and never trusts a posted browser status',async()=>{
  const s=await setup();s.set({status:'pending'});const path=`/api/billing/orders/${s.order.id}/refresh`;
  let r=await s.call('POST',path,{status:'paid',amountSen:1});expect((await r.json()as any).order.status).toBe('pending');
  s.set({status:'paid'});r=await s.call('POST',path);const result=await r.json()as any;expect(result.order.status).toBe('paid');expect(result.entitlement.package).toBe('foto');expect(result.payment.testMode).toBe(true);
  const n=s.calls();expect((await(await s.call('POST',path)).json()as any).result).toBe('unchanged');expect(s.calls()).toBe(n);
 });
 it('checks ownership/authentication before querying CHIP and drops the test flag outside local test',async()=>{
  const s=await setup(),path=`/api/billing/orders/${s.order.id}/refresh`,other=await s.h.signIn(`other-${uniq()}@example.com`);
  expect((await s.call('POST',path,undefined,'')).status).toBe(401);expect((await s.call('POST',path,undefined,other)).status).toBe(404);
  expect(s.calls()).toBe(0);
  // outside the local sandbox the same check is the return page's backup for a lost callback: no test-mode flag on the answer
  const prod=await s.call('POST',path,undefined,s.cookie,{...local,PAYMENT_MODE:'',PUBLIC_ORIGIN:'https://kenang.warkah.com.my'});expect(prod.status).toBe(200);
  expect((await prod.json()as any).payment).toBeUndefined();expect(s.calls()).toBe(1);
 });
 it.each([{isTest:false},{orderId:'another-order'},{providerRef:'another-purchase'}])('refuses an incompatible payment %j',async value=>{
  const s=await setup();s.set(value);const r=await s.call('POST',`/api/billing/orders/${s.order.id}/refresh`);expect([409,502]).toContain(r.status);
  const state=await(await s.call('GET',`/api/billing/orders/${s.order.id}`)).json()as any;expect(state.order.status).toBe('pending');expect(state.entitlement.package).toBe('preview');
 });
 it.each([{amountSen:1},{currency:'USD'}])('does not activate for a wrong amount/currency %j',async value=>{
  const s=await setup();s.set(value);const r=await s.call('POST',`/api/billing/orders/${s.order.id}/refresh`);expect((await r.json()as any).result).toBe('amount_mismatch');
  const state=await(await s.call('GET',`/api/billing/orders/${s.order.id}`)).json()as any;expect(state.entitlement.package).toBe('preview');
 });
 it('supports concurrent refreshes without duplicate events or grants',async()=>{
  const s=await setup(),path=`/api/billing/orders/${s.order.id}/refresh`;await Promise.all([s.call('POST',path),s.call('POST',path)]);
  const state=await(await s.call('GET',`/api/billing/orders/${s.order.id}`)).json()as any;expect(state.entitlement.package).toBe('foto');
  const row=await env.DB.prepare('SELECT COUNT(*) AS n FROM payment_events WHERE order_id=?').bind(s.order.id).first<{n:number}>();expect(row?.n).toBe(1);
 });
 it('replaces an old fake checkout instead of sending its URL to CHIP',async()=>{
  const s=await setup();
  await env.DB.prepare("UPDATE orders SET provider='fake', checkout_url='https://fake-pay.invalid/old' WHERE id=?").bind(s.order.id).run();
  const response=await s.call('POST','/api/billing/checkout',{weddingId:s.wedding.id,package:'foto'});
  expect(response.status).toBe(201);const next=await response.json()as any;
  expect(next.reused).toBe(false);expect(next.order.id).not.toBe(s.order.id);expect(next.checkoutUrl).toMatch(/^https:\/\/gate\.chip-in\.asia\//);
  expect((await(await s.call('GET',`/api/billing/orders/${s.order.id}`)).json()as any).order.status).toBe('expired');
 });
 it('shows test configuration missing without offering fake online payment',async()=>{
  const s=await setup();const app=createApp();const r=await app.request(`http://localhost:8793/api/billing/weddings/${s.wedding.id}`,{headers:{Cookie:s.cookie}},{...local,CHIP_API_KEY:'',CHIP_BRAND_ID:''});expect((await r.json()as any).payment).toMatchObject({online:false,testMode:true});
 });
});
describe('CHIP test credential guard',()=>{
 it.each([false,undefined,true])('requires real API is_test=true before opening a sandbox checkout: %s',async is_test=>{
  const provider=new ChipProvider({apiKey:'fixture-secret',brandId:'fixture-brand',requireTest:true,fetch:(async()=>new Response(JSON.stringify({id:REF,checkout_url:`https://gate.chip-in.asia/p/${REF}/`,is_test})))as typeof fetch});
  const result=provider.createCheckout({orderId:'test-order',amountSen:7900,description:'Test',email:'test@example.com',successRedirect:'http://localhost:5193/ok',failureRedirect:'http://localhost:5193/no'});
  if(is_test===true)expect((await result).providerRef).toBe(REF);else await expect(result).rejects.toThrow('chip_test_mode_required');
 });
});
