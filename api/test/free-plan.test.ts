import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { PACKAGES } from "../../shared/packages";
import { cleanup } from "../src/lib/cleanup";
import { grantPackage } from "../src/lib/entitlements";
import { syncExpiry } from "../src/lib/events";
import { capacityView, uploadError } from "../../src/lib/guest-errors.js";
import migration from "../migrations/0013_free_all_features.sql?raw";
import { harness, jpeg, mp4, ogg, uniq } from "./helpers";

async function setup() {
  const h = harness(), cookie = await h.signIn(`free-${uniq()}@example.com`);
  const {wedding} = await h.json(await h.call("POST","/api/weddings",{partner1:"A",partner2:"B",weddingDate:"2027-01-15"},cookie));
  const {event} = await h.json(await h.call("POST",`/api/weddings/${wedding.id}/events`,{name:"Majlis"},cookie));
  return {h,cookie,wedding,event};
}
const count = async (id:string) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(id).first<{n:number}>())!.n;
const post = (h:ReturnType<typeof harness>,slug:string,type:string,clientId=crypto.randomUUID()) => h.upload(`/api/e/${slug}/memories`, {type,name:"Guest",message:"Caption or wish",clientId}, type==="message"?null:type==="voice"?ogg():["video","boomerang"].includes(type)?mp4("video/mp4"):jpeg());

describe("all-feature free events",()=>{
 it("includes paid media durations, every frame and every feature, with its own event window",async()=>{
  const {h,wedding,event}=await setup();
  expect(wedding.entitlement).toMatchObject({package:"preview",memoryCap:3,photoCap:null,eventSlots:1,voiceMaxSeconds:60,videoMaxSeconds:30,framesCap:null,accessDays:3,flags:PACKAGES.foto.flags});
  const cfg=(await h.json(await h.call("GET",`/api/e/${event.slug}`))).event;
  expect(cfg).toMatchObject({memoryCap:3,framesCap:null,voiceMaxSeconds:60,videoMaxSeconds:30,features:PACKAGES.foto.flags});
  expect(cfg.frameIds.length).toBeGreaterThan(1);
  expect(event.expiresAt).toBe(Date.parse("2027-01-18T23:59:59+08:00"));
 });
 it.each(["photo","strip","message","voice","video","boomerang"])("accepts a free %s memory through the normal route",async(type)=>{
  const {h,event}=await setup(); const res=await post(h,event.slug,type);expect(res.status).toBe(201);expect((await h.json(res)).memory).toMatchObject({type,status:"pending"});
 });
 it("shares the allowance with couple uploads, includes private/hidden content, and safely retries at the last slot",async()=>{
  const {h,cookie,event}=await setup();
  const first=(await h.json(await post(h,event.slug,"photo"))).memory;
  await h.call("POST",`/api/events/${event.id}/memories/status`,{ids:[first.id],status:"rejected"},cookie);
  expect((await h.upload(`/api/events/${event.id}/memories`,{type:"photo",message:"Couple"},jpeg(),cookie)).status).toBe(201);
  const id=crypto.randomUUID();const results=await Promise.all([post(h,event.slug,"video",id),post(h,event.slug,"video",id)]);
  expect(results.every(r=>[200,201].includes(r.status))).toBe(true);
  const [a,b]=await Promise.all(results.map(r=>h.json(r)));expect(a.memory.id).toBe(b.memory.id);expect(await count(event.id)).toBe(3);
  expect((await env.MEDIA.list({prefix:`memories/${event.id}/`})).objects).toHaveLength(3);
  const blocked=await h.upload(`/api/events/${event.id}/memories`,{type:"message",message:"Fourth"},null,cookie);
  expect(blocked.status).toBe(403);expect(await h.json(blocked)).toEqual({error:"memory_limit"});
  expect(uploadError({code:"memory_limit",status:403})).toMatchObject({kind:"memoryLimit",final:true});
  expect(capacityView({open:true,memoryCap:3,memoriesLeft:0})).toMatchObject({allBlocked:true,photosBlocked:true,closed:false});
 });
 it("allows only three simultaneous distinct submissions and removes refused R2 files",async()=>{
  const {h,event}=await setup();const results=await Promise.all(Array.from({length:6},()=>post(h,event.slug,"photo")));
  expect(results.filter(r=>r.status===201)).toHaveLength(3);expect(await count(event.id)).toBe(3);
  expect((await env.MEDIA.list({prefix:`memories/${event.id}/`})).objects).toHaveLength(3);
 });
 it("updates old free entitlements without deleting existing memories or changing approval, prices, paid packages or dates",async()=>{
  const {h,cookie,wedding,event}=await setup();
  await env.DB.prepare("UPDATE entitlements SET photo_cap=10,video_max_s=0,voice_max_s=15,frames_cap=1,flags_json='{}' WHERE wedding_id=?").bind(wedding.id).run();
  await h.call("PATCH",`/api/events/${event.id}`,{settings:{autoApprove:"text"}},cookie);
  for(let i=0;i<4;i++)await env.DB.prepare("INSERT INTO memories(id,event_id,type,message,status,created_at,expire_at) VALUES(?,?,'message','Existing','pending',?,?)").bind(crypto.randomUUID(),event.id,h.clock.now,event.expiresAt).run();
  await env.DB.prepare(migration).run();
  const cfg=(await h.json(await h.call("GET",`/api/e/${event.slug}`))).event;
  expect(cfg).toMatchObject({memoryCap:3,framesCap:null,voiceMaxSeconds:60,videoMaxSeconds:15,autoApprove:"text",expiresAt:event.expiresAt,features:{video:true,zip:true}});
  expect(await count(event.id)).toBe(4);expect((await post(h,event.slug,"photo")).status).toBe(403);
  expect(PACKAGES.foto.priceSen).toBe(7900);
 });
 it("upgrading preserves the event and its memories, removes the trial allowance and keeps the same removal day",async()=>{
  const {h,wedding,event}=await setup();for(let i=0;i<3;i++)await post(h,event.slug,"message");
  await grantPackage(env.DB,wedding.id,"foto",h.clock.now);await syncExpiry(env.DB,wedding.id);
  const cfg=(await h.json(await h.call("GET",`/api/e/${event.slug}`))).event;
  expect(cfg).toMatchObject({slug:event.slug,memoryCap:null,accessDays:14});expect((await post(h,event.slug,"video")).status).toBe(201);expect(await count(event.id)).toBe(4);
  const dates=await env.DB.prepare("SELECT expire_at FROM memories WHERE event_id=?").bind(event.id).all<{expire_at:number}>();expect(dates.results.every(m=>m.expire_at===cfg.removesAt)).toBe(true);expect(cfg.removesAt).toBe(Date.parse("2027-03-16T23:59:59+08:00")); // 60 days after the event, whatever the package
 });
 it("locks a free event after 3 days but purges its memories, comments, reactions, covers and custom frames only on day 60, retaining the account/event",async()=>{
  const {h,cookie,wedding,event}=await setup();await h.call("PATCH",`/api/events/${event.id}`,{settings:{autoApprove:"all"}},cookie);
  const memory=(await h.json(await post(h,event.slug,"photo"))).memory;
  await h.call("PUT",`/api/e/${event.slug}/memories/${memory.id}/reaction`,{deviceId:crypto.randomUUID(),emoji:"❤️"});
  await h.call("POST",`/api/e/${event.slug}/memories/${memory.id}/comments`,{name:"A",text:"Hello"});
  const cover=`covers/${event.id}/test.jpg`,frame=`frames/${event.id}/test.png`;await env.MEDIA.put(cover,"cover");await env.MEDIA.put(frame,"frame");
  const orphanKeys=[`covers/${event.id}/old.jpg`,`frames/${event.id}/old.png`,`memories/${event.id}/interrupted.jpg`];for(const key of orphanKeys)await env.MEDIA.put(key,"old version");
  await env.DB.prepare("UPDATE events SET cover_key=?,frame_key=? WHERE id=?").bind(cover,frame,event.id).run();
  expect((await h.call("GET",`/api/e/${event.slug}/memories`)).status).toBe(200);
  const end=event.expiresAt;await cleanup(env,end-1);expect(await count(event.id)).toBe(1);expect(await env.MEDIA.get(cover)).not.toBeNull();
  h.clock.now=end+1;expect((await post(h,event.slug,"message")).status).toBe(410);await cleanup(env,h.clock.now);
  expect(await count(event.id)).toBe(1);expect(await env.MEDIA.get(cover)).not.toBeNull(); // locked, not deleted
  await cleanup(env,event.removesAt-1);expect(await count(event.id)).toBe(1);for(const key of orphanKeys)expect(await env.MEDIA.get(key)).not.toBeNull();
  h.clock.now=event.removesAt+1;await cleanup(env,h.clock.now);
  expect(await count(event.id)).toBe(0);for(const key of orphanKeys)expect(await env.MEDIA.get(key)).toBeNull();expect((await env.MEDIA.list({prefix:`memories/${event.id}/`})).objects).toHaveLength(0);expect(await env.MEDIA.get(cover)).toBeNull();expect(await env.MEDIA.get(frame)).toBeNull();expect(await env.MEDIA.get(`memories/${event.id}/${memory.id}.jpg`)).toBeNull();
  expect(await env.DB.prepare("SELECT 1 FROM comments WHERE memory_id=?").bind(memory.id).first()).toBeNull();expect(await env.DB.prepare("SELECT 1 FROM reactions WHERE memory_id=?").bind(memory.id).first()).toBeNull();
  expect(await env.DB.prepare("SELECT cover_key,frame_key FROM events WHERE id=?").bind(event.id).first()).toEqual({cover_key:null,frame_key:null});
  expect((await env.DB.prepare("SELECT removed_at FROM events WHERE id=?").bind(event.id).first<{removed_at:number}>())!.removed_at).toBe(h.clock.now);
  expect(await env.DB.prepare("SELECT 1 FROM weddings WHERE id=?").bind(wedding.id).first()).not.toBeNull();
 });
 it("keeps a failed cover deletion retryable, and keeps free and paid covers alike until the removal day",async()=>{
  const {event}=await setup();const key=`covers/${event.id}/retry.jpg`;await env.MEDIA.put(key,"cover");await env.DB.prepare("UPDATE events SET cover_key=? WHERE id=?").bind(key,event.id).run();
  await cleanup(env,event.expiresAt+1);expect(await env.MEDIA.get(key)).not.toBeNull(); // the free wall has locked; the cover stays for the couple
  const failed={...env,MEDIA:{list:(o:R2ListOptions)=>env.MEDIA.list(o),delete:async()=>{throw new Error("temporary R2 failure")}}} as unknown as Cloudflare.Env;
  await expect(cleanup(failed,event.removesAt+1)).rejects.toThrow("temporary R2 failure");
  expect(await env.DB.prepare("SELECT cover_key,removed_at FROM events WHERE id=?").bind(event.id).first()).toEqual({cover_key:key,removed_at:null});
  await cleanup(env,event.removesAt+1);expect(await env.MEDIA.get(key)).toBeNull();
  const paid=await setup();await grantPackage(env.DB,paid.wedding.id,"foto",paid.h.clock.now);const paidKey=`covers/${paid.event.id}/paid.jpg`;await env.MEDIA.put(paidKey,"paid");await env.DB.prepare("UPDATE events SET cover_key=? WHERE id=?").bind(paidKey,paid.event.id).run();
  await cleanup(env,Date.parse("2027-02-14T00:00:00+08:00"));expect(await env.MEDIA.get(paidKey)).not.toBeNull(); // past Premium's 14 days, and past the old 30-day grace
  await cleanup(env,Date.parse("2027-03-17T00:00:00+08:00"));expect(await env.MEDIA.get(paidKey)).toBeNull(); // day 60 for every package
 });
});
