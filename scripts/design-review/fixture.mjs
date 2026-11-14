import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PACKAGES } from '../../shared/packages.ts';
const root=resolve(import.meta.dirname,'../..');
const demo=JSON.parse(readFileSync(resolve(root,'events/demo.json'),'utf8'));
export async function installFixture(context, profile='couple') {
 const today=new Date(Date.now()+8*3600e3).toISOString().slice(0,10),date=n=>new Date(Date.parse(today)+n*864e5).toISOString().slice(0,10);
 const ent=id=>{const p=PACKAGES[id];return {package:id,label:p.label,eventSlots:p.eventSlots,photoCap:p.photoCap,memoryCap:p.memoryCap,voiceMaxSeconds:p.voiceMaxS,videoMaxSeconds:p.videoMaxS,framesCap:p.framesCap,accessDays:p.accessDays,flags:p.flags}};
 const offer=id=>{const p=PACKAGES[id];return {...ent(id),package:id,amountSen:p.priceSen,listPriceSen:p.priceSen,compareAtPriceSen:p.compareAtPriceSen,label:p.label}};
 const event=(id,slug,name,n)=>({id,slug,name,weddingId:'review-wedding',date:date(n),hashtag:'#AimanAlyana',eventCode:'REVIEW',createdAt:Date.now()-864e5,accessDays:14,expiresAt:Date.now()+10*864e5,acceptingUploads:profile!=='closed',coverUrl:'/demo-media/cover.webp',frameOverlayUrl:null,settings:{autoApprove:'text',thanks:'Terima kasih kerana meraikan hari bahagia kami.',welcome:'Selamat datang. Kongsi kenangan dan doa anda.',time:'19:30',location:'Dewan Seri Endon',frames:['polaroid','themed','strip-cream','none'],wall:{layout:'meja',seconds:7,showWishes:true,showQr:true,showTicker:true,musicUrl:''},quiz:demo.quiz}});
 let wedding={id:'review-wedding',slug:'review-couple',partner1:'Aiman',partner2:'Alyana',partner1Full:'Muhammad Aiman',partner2Full:'Nur Alyana',weddingDate:today,venue:'Dewan Seri Endon',address:'Putrajaya, Malaysia',theme:{...demo.theme,decoration:'minimal'},createdAt:Date.now()-864e5,entitlement:ent(profile==='free'?'preview':profile==='upgrade-paid'?'foto':'penuh'),events:[event('review-event','review-event','Majlis Resepsi',0),event('review-akad','review-akad','Majlis Akad Nikah',1)]};
 if(['free','upgrade-paid','add-event'].includes(profile))wedding.events=wedding.events.slice(0,1);
 let weddings=['empty','wizard'].includes(profile)?[]:[wedding];
 if(profile==='incomplete')wedding.events=[];
 if(profile==='no-quiz')wedding.events.forEach(e=>e.settings.quiz=[]);
 if(profile==='expired')for(const e of wedding.events){e.expiresAt=Date.now()-864e5;e.acceptingUploads=false;e.date=date(-30)}
 const assets=['cake','garden','steps','cover'];
 const memories=profile==='no-memories'?[]:Array.from({length:profile==='free'?3:14},(_,i)=>({id:'review-memory-'+i,slug:'review-event',type:i%3===1?'message':'photo',name:['Kak Ain','Mak Long','Haziq','Mei Ling'][i%4],message:i%3===1?'Semoga bahagia hingga ke syurga. Terima kasih kerana menjemput kami meraikan hari istimewa ini.':i===0?'Kenangan bersama keluarga. '+ 'Semoga hari ini menjadi permulaan yang indah untuk kalian berdua. '.repeat(5):'Satu kenangan indah bersama anda berdua.',frame:'polaroid',mediaUrl:i%3===1?'':'/demo-media/'+assets[i%4]+'.webp',status:i<4?'pending':i<12?'approved':'rejected',private:i===13,source:'guest',createdAt:Date.now()-i*3600e3,reactions:{heart:i%4,love:1},hearts:i%4,comments:[]}));
 const staffRow=()=>({id:wedding.id,names:wedding.partner1+' & '+wedding.partner2,ownerEmail:'couple@example.test',entitlement:profile==='staff-top'?ent('penuh'):ent('preview'),events:wedding.events,offers:profile==='staff-top'?[]:[offer('foto')]});
 const mutations=[],unexpected=[];
 await context.route('**/site/**',route=>{const name=new URL(route.request().url()).pathname.split('/').at(-1),path=resolve(root,'site-photos-out',name);return existsSync(path)?route.fulfill({path,contentType:'image/webp'}):route.fulfill({path:resolve(root,'public/demo-media/cover.webp'),contentType:'image/webp'})});
 await context.route('**/api/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,method=req.method(),q=new URL(req.url()).searchParams;let body={};try{body=req.postDataJSON()||{}}catch{}
  if(!['GET','HEAD'].includes(method))mutations.push({method,path});
  const ok=(json,status=200)=>route.fulfill({json,status});
  if(path==='/api/auth/me')return ok({user:profile.startsWith('signin')?null:{id:'review-owner',email:'couple@example.test',role:profile.startsWith('staff')?'admin':'couple'}});
  if(path==='/api/auth/otp/request')return ok({ok:true});
  if(path==='/api/auth/otp/verify')return ok({error:'invalid_code'},400);
  if(path==='/api/auth/logout')return ok({ok:true});
  if(path==='/api/weddings'&&method==='GET')return profile==='load-error'?ok({error:'internal'},503):ok({weddings});
  if(path==='/api/weddings'&&method==='POST'){wedding={...wedding,...body,entitlement:ent('preview'),events:[]};weddings=[wedding];return ok({wedding},201)}
  if(path==='/api/weddings/review-wedding'&&method==='PATCH'){Object.assign(wedding,body);return ok({wedding})}
  if(path==='/api/weddings/review-wedding/events'&&method==='POST'){const e={...event('created-event','created-event','Majlis Resepsi',0),...body};wedding.events.push(e);return ok({event:e},201)}
  if(path.startsWith('/api/billing/weddings/'))return ok({wedding,entitlement:wedding.entitlement,offers:wedding.entitlement.package==='preview'?[offer('foto')]:[],orders:[],payment:{online:false,whatsapp:'60100000000'},pendingPayment:null});
  if(path.startsWith('/api/billing/orders/')){const status=profile.replace('payment-','');return ok({order:{id:'review-order',weddingId:wedding.id,package:'foto',amountSen:PACKAGES.foto.priceSen,status:status==='unfinished'?'pending':status,checkoutUrl:'https://example.invalid/sample-checkout',expiresAt:Date.now()+864e5},entitlement:ent('foto')})}
  if(path==='/api/admin/weddings')return ok({weddings:profile==='staff-empty'?[]:[staffRow()]});
  if(path.includes('/api/admin/weddings/')&&path.endsWith('/grant'))return ok({wedding:staffRow()});
  const e=wedding.events.find(e=>path===`/api/e/${e.slug}`||path.startsWith(`/api/e/${e.slug}/`)||path.startsWith(`/api/events/${e.id}`));
  if(path.startsWith('/api/w/'))return ok({wedding,events:wedding.events});
  if(e){
   if(path===`/api/e/${e.slug}`)return ok({event:{...demo,...e,couple:{first:wedding.partner1,second:wedding.partner2,firstFull:wedding.partner1Full,secondFull:wedding.partner2Full},theme:wedding.theme,package:wedding.entitlement.package,framesCap:wedding.entitlement.framesCap,memoryCap:wedding.entitlement.memoryCap,frameIds:e.settings.frames,wall:e.settings.wall,autoApprove:e.settings.autoApprove,thanks:e.settings.thanks,quiz:e.settings.quiz,venue:e.settings.location,date:e.date,dateLabel:e.date,uploadsOpen:e.acceptingUploads&&profile!=='expired',permanent:profile!=='expired'}});
   if(path.endsWith('/memories/status')){for(const m of memories)if(body.ids.includes(m.id))m.status=body.status;return ok({updated:body.ids.length})}
   if(path.endsWith('/memories'))return ok({memories:path.startsWith('/api/e/')?memories.filter(m=>m.status==='approved'&&!m.private):memories,nextCursor:null});
   if(path.endsWith('/capacity'))return ok({open:true,photoCap:null,memoryCap:null,photosLeft:null,memoriesLeft:null});
   if(path.includes('/comments'))return ok({comments:[{id:'comment-sample',name:'Kak Ain',text:'Cantiknya gambar ini!',createdAt:Date.now()}]});
   if(method==='PATCH'){Object.assign(e,{...body,settings:{...e.settings,...body.settings}});return ok({event:e})}
   if(method==='DELETE')return ok({ok:true});
  }
  unexpected.push(method+' '+path);return ok({error:'not_found'},404);
 });
 // Legacy Studio is rendered with an isolated in-browser stand-in, never a Firebase login.
 if(profile==='legacy'){
  await context.addInitScript(config=>{window.__reviewLegacy={mode:'firebase',hasStudio:true,user:{email:'staff@example.test'},whenAuth:async()=>({email:'staff@example.test'}),adminListEvents:async()=>[{slug:'review-event',owners:['couple@example.test'],config}],adminLoadSettings:async()=>({autoApprove:'text'}),getSettings:()=>({autoApprove:'text',thanks:'',quiz:[]})}}, {...demo,slug:'review-event',date:today,expiresAt:Date.now()+864e5,accessDays:14});
  await context.route(/\/src\/lib\/store\.js(?:\?.*)?$/,async route=>{const response=await route.fetch();const source=await response.text();return route.fulfill({response,body:source.replace('export function getStore() {','function originalGetStore() {')+'\nexport function getStore(){ return window.__reviewLegacy || originalGetStore(); }\n'})});
 }
 return {wedding,mutations,unexpected};
}
