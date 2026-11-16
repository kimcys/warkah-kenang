import { env } from "cloudflare:test";
import { describe, it, expect } from "vitest";
import { PACKAGES } from "../../shared/packages";
import { offersFor } from "../src/lib/billing";
import { grantPackage } from "../src/lib/entitlements";
import { studioPackageAllowed } from "../../src/lib/packages.js";
import { offerPrice, upgradeRequestMessage } from "../../src/lib/billing-view.js";
import { harness, uniq } from "./helpers";

async function owner(){const h=harness(),cookie=await h.signIn(`sales-${uniq()}@example.com`);const{wedding}=await h.json(await h.call("POST","/api/weddings",{partner1:"Mei",partner2:"Faris",weddingDate:"2027-01-15"},cookie));return{h,cookie,wedding};}
describe("one paid plan",()=>{
 it("keeps payable and reference prices distinct",()=>{
  expect(PACKAGES.foto).toMatchObject({priceSen:7900,compareAtPriceSen:9900,eventSlots:1,availableForSale:true});
  expect(Object.keys(PACKAGES)).toEqual(["preview","foto"]);
  const [offer]=offersFor("preview");expect(offersFor("preview")).toHaveLength(1);
  expect(offer).toMatchObject({package:"foto",amountSen:7900,listPriceSen:7900,compareAtPriceSen:9900,memoryCap:null});
  expect(offerPrice(offer)).toEqual({pay:"RM79",full:"RM79",isDifference:false});
  expect(offersFor("foto")).toEqual([]);
  expect(upgradeRequestMessage({names:"Mei & Faris",offer,weddingId:"owned",eventSlug:"owned-event",origin:"https://local.test"})).toBe("Salam, saya mahu naik taraf pakej ke Warkah Premium (RM79) untuk majlis Mei & Faris.\nPautan majlis: https://local.test/owned-event\nID: owned");
 });
 it("rejects a package that does not exist at the checkout endpoint without creating orders",async()=>{
  const{h,cookie,wedding}=await owner();
  const res=await h.call("POST","/api/billing/checkout",{weddingId:wedding.id,package:"missing"},cookie);
  expect(res.status).toBe(400);
  expect((await env.DB.prepare("SELECT COUNT(*) n FROM orders WHERE wedding_id = ?").bind(wedding.id).first<any>()).n).toBe(0);
 });
 it("restricts new Studio products to the supported paid plan",()=>{
  expect(studioPackageAllowed("foto",undefined)).toBe(true);expect(studioPackageAllowed("preview",undefined)).toBe(false);
  expect(studioPackageAllowed("foto","foto")).toBe(true);
 });
 it("keeps both existing legacy events, closed switches, native memories and private states unchanged",async()=>{
  const{h,cookie,wedding}=await owner();await grantPackage(env.DB,wedding.id,"foto",h.clock.now);await env.DB.prepare("UPDATE entitlements SET event_slots = 2 WHERE wedding_id = ?").bind(wedding.id).run();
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
 it("blocks an unknown staff grant and records one audited Premium activation under concurrency",async()=>{
  const{h,wedding}=await owner();const email=`staff-${uniq()}@example.com`,admin=await h.signIn(email);
  await env.DB.prepare("UPDATE users SET role = 'admin' WHERE email = ?").bind(email).run();
  const grant=(body:object)=>h.call("POST",`/api/admin/weddings/${wedding.id}/grant`,body,admin);
  for(const amountSen of [0,14900]){const res=await grant({package:"missing",amountSen,note:"Not a package"});expect(res.status).toBe(400);}
  expect((await env.DB.prepare("SELECT COUNT(*) n FROM orders WHERE wedding_id = ?").bind(wedding.id).first<any>()).n).toBe(0);
  const results=await Promise.all([1,2,3].map(()=>grant({package:"foto",amountSen:7900,note:"Bank reference TEST"})));
  expect(results.map(r=>r.status).sort()).toEqual([200,409,409]);
  const orders=await env.DB.prepare("SELECT amount_sen,note FROM orders WHERE wedding_id = ?").bind(wedding.id).all<any>();
  expect(orders.results).toHaveLength(1);expect(orders.results[0]).toEqual({amount_sen:7900,note:`manual by ${email}: Bank reference TEST`});
 });
});
