import { env } from "cloudflare:test";
import { describe, it, expect } from "vitest";
import { PACKAGES } from "../../shared/packages";
import { offersFor, quote, packageOfSku, startCheckout } from "../src/lib/billing";
import { grantPackage, getEntitlement } from "../src/lib/entitlements";
import { studioPackageAllowed } from "../../src/lib/packages.js";
import { offerPrice, upgradeRequestMessage } from "../../src/lib/billing-view.js";
import { FakeProvider } from "../src/lib/payments/fake";
import { harness, uniq } from "./helpers";

async function owner(){const h=harness(),cookie=await h.signIn(`sales-${uniq()}@example.com`);const{wedding}=await h.json(await h.call("POST","/api/weddings",{partner1:"Mei",partner2:"Faris",weddingDate:"2027-01-15"},cookie));return{h,cookie,wedding};}
describe("two public plans and historical fulfillment",()=>{
 it("keeps payable, reference and historic prices distinct",()=>{
  expect(PACKAGES.foto).toMatchObject({priceSen:7900,compareAtPriceSen:9900,eventSlots:1,availableForSale:true});
  expect(PACKAGES.penuh).toMatchObject({priceSen:14900,eventSlots:2,availableForSale:false});
  const [offer]=offersFor("preview");expect(offersFor("preview")).toHaveLength(1);
  expect(offer).toMatchObject({package:"foto",amountSen:7900,listPriceSen:7900,compareAtPriceSen:9900,memoryCap:null});
  expect(offerPrice(offer)).toEqual({pay:"RM79",full:"RM79",isDifference:false});
  expect(quote("preview","penuh")).toEqual({ok:false,error:"not_for_sale"});
  expect(offersFor("foto")).toEqual([]);expect(offersFor("penuh")).toEqual([]);
  expect(packageOfSku("package:penuh")).toBe("penuh");
  expect(upgradeRequestMessage({names:"Mei & Faris",offer,weddingId:"owned",eventSlug:"owned-event",origin:"https://local.test"})).toBe("Salam, saya mahu naik taraf pakej ke Warkah Premium (RM79) untuk majlis Mei & Faris.\nPautan majlis: https://local.test/owned-event\nID: owned");
 });
 it("rejects a retired target at both the direct checkout endpoint and service without creating orders",async()=>{
  const{h,cookie,wedding}=await owner();
  const res=await h.call("POST","/api/billing/checkout",{weddingId:wedding.id,package:"penuh"},cookie);
  expect(res.status).toBe(400);expect(await h.json(res)).toEqual({error:"not_for_sale"});
  const provider=new FakeProvider();expect(await startCheckout(env.DB,provider,{weddingId:wedding.id,email:"test@example.com",target:"penuh",amountSen:14900,origin:env.PUBLIC_ORIGIN},h.clock.now)).toEqual({ok:false,error:"not_for_sale"});
  expect(provider.calls).toHaveLength(0);expect((await env.DB.prepare("SELECT COUNT(*) n FROM orders WHERE wedding_id = ?").bind(wedding.id).first<any>()).n).toBe(0);
 });
 it.each([14900,7000])("fulfills a recorded historical order at %i sen without opening new retired sales",async amount=>{
  const{h,cookie,wedding}=await owner();if(amount===7000)await grantPackage(env.DB,wedding.id,"foto",h.clock.now);
  const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO orders(id,wedding_id,sku,amount_sen,currency,status,provider,idempotency_key,created_at,checkout_url) VALUES(?,?,'package:penuh',?,'MYR','pending','fake',?,?,'https://fake-pay.invalid/historical')").bind(id,wedding.id,amount,`historical:${id}`,h.clock.now).run();
  const billing=await h.json(await h.call("GET",`/api/billing/weddings/${wedding.id}`,undefined,cookie));expect(billing.pendingPayment).toMatchObject({id,amountSen:amount,package:"penuh"});
  expect((await h.call("POST","/api/billing/checkout",{weddingId:wedding.id,package:"penuh"},cookie)).status).toBe(400);
  expect(await env.DB.prepare("SELECT status,amount_sen FROM orders WHERE id = ?").bind(id).first()).toEqual({status:"pending",amount_sen:amount});
  const wrong=await h.json(await h.call("POST","/api/billing/webhook/fake",{orderId:id,status:"paid",amountSen:amount+1,eventId:uniq()}));expect(wrong.result).toBe("amount_mismatch");
  const paid={orderId:id,status:"paid",amountSen:amount,eventId:uniq()};expect((await h.json(await h.call("POST","/api/billing/webhook/fake",paid))).result).toBe("granted");
  expect((await h.json(await h.call("POST","/api/billing/webhook/fake",paid))).result).toBe("duplicate");
  expect(await getEntitlement(env.DB,wedding.id)).toMatchObject({package:"penuh",event_slots:2,access_days:14});
  const first=await h.json(await h.call("POST",`/api/weddings/${wedding.id}/events`,{name:"First"},cookie));const second=await h.json(await h.call("POST",`/api/weddings/${wedding.id}/events`,{name:"Second"},cookie));
  expect(first.event.id).toBeTruthy();expect(second.event.id).toBeTruthy();
  expect((await h.call("POST",`/api/weddings/${wedding.id}/events`,{name:"Third"},cookie)).status).toBe(403);
  expect((await h.json(await h.call("GET",`/api/billing/weddings/${wedding.id}`,undefined,cookie))).offers).toEqual([]);
  expect((await h.json(await h.call("POST","/api/billing/webhook/fake",{...paid,status:"refunded",eventId:uniq()}))).result).toBe("refunded");
  expect((await getEntitlement(env.DB,wedding.id))?.package).toBe("penuh"); // refunds still require review
 });
 it("restricts new Studio products while retaining historical and custom access workflows",()=>{
  expect(studioPackageAllowed("foto",undefined)).toBe(true);expect(studioPackageAllowed("preview",undefined)).toBe(false);
  expect(studioPackageAllowed("penuh",undefined)).toBe(false);expect(studioPackageAllowed("penuh","foto")).toBe(false);
  expect(studioPackageAllowed("penuh","penuh")).toBe(true);expect(studioPackageAllowed("foto","penuh")).toBe(false);
 });
 it("keeps both existing legacy events, closed switches, native memories and private states unchanged",async()=>{
  const{h,cookie,wedding}=await owner();await grantPackage(env.DB,wedding.id,"penuh",h.clock.now);
  const ids=[];
  for(const name of["Akad","Resepsi"]){const{event}=await h.json(await h.call("POST",`/api/weddings/${wedding.id}/events`,{name},cookie));ids.push(event.id);
   await env.DB.prepare("INSERT INTO memories(id,event_id,type,message,status,private,created_at,expire_at) VALUES(?,?,'message','Native 林 தமிழ்','pending',1,?,?)").bind(crypto.randomUUID(),event.id,h.clock.now,event.expiresAt).run();}
  await env.DB.prepare("UPDATE events SET accepting_uploads=0 WHERE wedding_id=?").bind(wedding.id).run();
  const rows=()=>env.DB.prepare("SELECT id,starts_at,settings_json,accepting_uploads,deleted_at FROM events WHERE wedding_id=? ORDER BY id").bind(wedding.id).all();
  const before=await rows();const billing=await h.json(await h.call("GET",`/api/billing/weddings/${wedding.id}`,undefined,cookie));
  expect(billing.offers).toEqual([]);expect(billing.entitlement.eventSlots).toBe(2);
  expect((await h.call("POST","/api/billing/checkout",{weddingId:wedding.id,package:"foto"},cookie)).status).toBe(409);
  expect((await rows()).results).toEqual(before.results);
  for(const id of ids)expect(await env.DB.prepare("SELECT message,status,private FROM memories WHERE event_id=?").bind(id).first()).toEqual({message:"Native 林 தமிழ்",status:"pending",private:1});
 });
 it("blocks direct retired staff grants and records one audited Premium activation under concurrency",async()=>{
  const{h,wedding}=await owner();const email=`staff-${uniq()}@example.com`,admin=await h.signIn(email);
  await env.DB.prepare("UPDATE users SET role = 'admin' WHERE email = ?").bind(email).run();
  const grant=(body:object)=>h.call("POST",`/api/admin/weddings/${wedding.id}/grant`,body,admin);
  for(const amountSen of [0,14900]){const res=await grant({package:"penuh",amountSen,note:"Not a historical fulfillment"});expect(res.status).toBe(400);expect(await h.json(res)).toEqual({error:"not_for_sale"});}
  expect((await env.DB.prepare("SELECT COUNT(*) n FROM orders WHERE wedding_id = ?").bind(wedding.id).first<any>()).n).toBe(0);
  const results=await Promise.all([1,2,3].map(()=>grant({package:"foto",amountSen:7900,note:"Bank reference TEST"})));
  expect(results.map(r=>r.status).sort()).toEqual([200,409,409]);
  const orders=await env.DB.prepare("SELECT amount_sen,note FROM orders WHERE wedding_id = ?").bind(wedding.id).all<any>();
  expect(orders.results).toHaveLength(1);expect(orders.results[0]).toEqual({amount_sen:7900,note:`manual by ${email}: Bank reference TEST`});
 });
});
