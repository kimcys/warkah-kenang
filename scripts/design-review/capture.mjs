const {chromium} = await import(process.env.REVIEW_PLAYWRIGHT || '/Users/hakimchica/.npm/_npx/705bc6b22212b352/node_modules/playwright-core/index.mjs');
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {createHash} from 'node:crypto';
import cases from './cases.mjs';
import {installFixture} from './fixture.mjs';
const ROOT=resolve(import.meta.dirname,'../..'),OUT=resolve(ROOT,process.env.REVIEW_OUT||'docs/redesign-review'),BASE=process.env.REVIEW_BASE||'http://127.0.0.1:5180';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE))throw Error('Review capture requires a loopback frontend.');
for(const dir of ['screens','pages','assets'])mkdirSync(resolve(OUT,dir),{recursive:true});
writeFileSync(resolve(OUT,'assets/current.css'),readFileSync(resolve(ROOT,'src/style.css')));
const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROME||'/Users/hakimchica/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',headless:true});
const previous=existsSync(resolve(OUT,'manifest.json'))?JSON.parse(readFileSync(resolve(OUT,'manifest.json'),'utf8')):[];
const records=new Map(previous.map(r=>[r.key,r])),fontResponses=new Map(),assetCache=new Map();
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function asset(url,page){
 if(!url||url.startsWith('data:'))return url;
 if(assetCache.has(url))return assetCache.get(url);
 const task=(async()=>{let data,type='';if(url.startsWith('blob:')){const encoded=await page.evaluate(async u=>{const b=await(await fetch(u)).blob();return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})},url);return encoded}
 const u=new URL(url,BASE);if(u.origin!==BASE)return '';
 const path=u.pathname.startsWith('/site/')?resolve(ROOT,'site-photos-out',u.pathname.split('/').at(-1)):resolve(ROOT,'public','.'+u.pathname);
 if(!existsSync(path))return '';
 data=readFileSync(path);const name=createHash('sha256').update(data).digest('hex').slice(0,15)+(extname(path)||'.bin');writeFileSync(resolve(OUT,'assets',name),data);return '../assets/'+name})();
 assetCache.set(url,task);return task;
}
async function snapshot(page,key,entry,device,lang){
 const serialized=await page.evaluate(async()=>{
  const original=document.body,clone=original.cloneNode(true);
  for(const el of clone.querySelectorAll('script,link,base'))el.remove();
  const srcInputs=original.querySelectorAll('input,textarea,select'),dstInputs=clone.querySelectorAll('input,textarea,select');
  srcInputs.forEach((el,i)=>{const target=dstInputs[i];if(el.tagName==='TEXTAREA')target.textContent=el.value;else if(el.tagName==='SELECT'){[...target.options].forEach((o,n)=>o.toggleAttribute('selected',el.options[n].selected))}else{target.setAttribute('value',el.type==='password'?'':el.value);target.toggleAttribute('checked',el.checked)}});
  const sources=original.querySelectorAll('img,canvas,iframe,video,audio'),targets=clone.querySelectorAll('img,canvas,iframe,video,audio');
  for(let i=0;i<sources.length;i++){
   const el=sources[i],target=targets[i];
   if(el.tagName==='CANVAS'){const img=document.createElement('img');img.className=el.className;img.style.cssText=el.style.cssText;img.width=el.width;img.height=el.height;try{img.src=el.toDataURL()}catch{}target.replaceWith(img)}
   if(el.tagName==='IFRAME'){const note=document.createElement('div');note.className=el.className;note.style.cssText='display:grid;place-items:center;text-align:center;background:#F5EDE0;color:#6B2119;padding:32px;';note.textContent='Guest preview — see the guest experience plan and companion guest review.';target.replaceWith(note)}
   if(el.tagName==='IMG'){target.src=el.currentSrc||el.src;target.removeAttribute('srcset');target.loading='eager'}
   if(['VIDEO','AUDIO'].includes(el.tagName)){target.removeAttribute('autoplay');target.removeAttribute('src');target.querySelectorAll('source').forEach(s=>s.remove())}
  }
  // Preserve current dashboard/editor navigation using review destinations instead of app event handlers.
  [...clone.querySelectorAll('.atabs button')].forEach((b,i)=>b.dataset.reviewId=['dashboard-ringkasan','dashboard-persediaan','dashboard-semakan','dashboard-kuiz','dashboard-muat','dashboard-tetapan'][i]);
  [...clone.querySelectorAll('.ed-tabs button')].forEach((b,i)=>b.dataset.reviewId=['edit-details','edit-look','edit-event','edit-preview'][i]);
  [...clone.querySelectorAll('.qrs-tabs button')].forEach((b,i)=>b.dataset.reviewId='qr-'+i);
  for(const el of clone.querySelectorAll('[autofocus],[contenteditable]')){el.removeAttribute('autofocus');el.removeAttribute('contenteditable')}
  const extras=[...document.head.querySelectorAll('style:not([data-vite-dev-id])')].map(s=>s.textContent).join('\n');
  return {html:clone.innerHTML,bodyAttrs:[...clone.attributes].map(a=>[a.name,a.value]),rootStyle:document.documentElement.getAttribute('style')||'',rootAttrs:[...document.documentElement.attributes].filter(a=>a.name!=='style').map(a=>[a.name,a.value]),extras};
 });
 // Localize image resources, including canvas/blob previews. No auth cookies or application scripts are exported.
 const urls=[...serialized.html.matchAll(/\bsrc="([^"]+)"/g)].map(m=>m[1]);
 for(const url of new Set(urls)){const local=await asset(url.replaceAll('&amp;','&'),page);serialized.html=serialized.html.split('src="'+url+'"').join('src="'+local+'"')}
 const doc=`<!doctype html><html lang="${lang}" style="${escape(serialized.rootStyle)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${escape(entry.title)} · Warkah review</title><link rel="stylesheet" href="../assets/fonts.css"><link rel="stylesheet" href="../assets/current.css"><link rel="stylesheet" href="../assets/review-page.css"><style>${serialized.extras}</style></head><body ${serialized.bodyAttrs.filter(([k])=>k!=='onload').map(([k,v])=>`${k}="${escape(v)}"`).join(' ')}>${serialized.html}<nav class="review-bar" aria-label="Design review navigation"><a href="../index.html">← Review index</a><span>${escape(entry.title)} · ${device} · ${lang.toUpperCase()}</span><select id="review-jump" aria-label="Choose captured page"></select><a href="../screens/${key}.jpg" target="_blank">Screenshot</a><span id="review-notice" role="status"></span></nav><script>window.REVIEW_META=${JSON.stringify({id:entry.id,device,lang,key,route:entry.url})};</script><script src="../assets/review-page.js"></script></body></html>`;
 writeFileSync(resolve(OUT,'pages',key+'.html'),doc);
}
const devices=(process.env.REVIEW_DEVICES||'desktop,phone').split(','),langs=(process.env.REVIEW_LANGS||'ms,en').split(','),only=process.env.REVIEW_ONLY?.split(',');
const tasks=[];for(const lang of langs)for(const device of devices)for(const entry of cases)if(!only||only.includes(entry.id))tasks.push({entry,device,lang});
let index=0,completed=0;
async function worker(){while(index<tasks.length){const {entry,device,lang}=tasks[index++],key=`${entry.id}--${device}--${lang}`;const ctx=await browser.newContext({viewport:device==='phone'?{width:390,height:844}:{width:1360,height:900},reducedMotion:'reduce',colorScheme:'light'});let fixture;
 try{
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===BASE||['fonts.googleapis.com','fonts.gstatic.com'].includes(u.hostname)?r.fallback():r.abort()});
  fixture=await installFixture(ctx,entry.profile);
  await ctx.addInitScript(l=>{localStorage.setItem('kenang-lang',l);localStorage.setItem('kenang-sound','off')},lang);
  const page=await ctx.newPage(),errors=[];page.setDefaultTimeout(7000);page.on('pageerror',e=>errors.push(e.message));page.on('response',async response=>{if(response.url().includes('fonts.'))try{fontResponses.set(response.url(),{type:response.headers()['content-type'],data:await response.body()})}catch{}});
  await page.goto(BASE+entry.url,{waitUntil:'domcontentloaded',timeout:25000});await page.locator(entry.wait).first().waitFor();
  if(entry.action)await entry.action(page);
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(200);
  if(entry.id==='settings-frame-library'){await page.evaluate(()=>document.querySelectorAll('img').forEach(i=>i.loading='eager'));await page.waitForFunction(()=>[...document.querySelectorAll('.frame-thumb')].every(img=>img.getAttribute('src')&&img.complete),{},{timeout:12000});}
  // Load lazy images before full-page capture, then return to the top.
  await page.evaluate(async()=>{document.querySelectorAll('img').forEach(e=>e.loading='eager');await Promise.all([...document.images].map(i=>i.complete?Promise.resolve():new Promise(r=>{i.onload=r;i.onerror=r;setTimeout(r,1200)})));window.scrollTo(0,0)});
  await page.screenshot({path:resolve(OUT,'screens',key+'.jpg'),type:'jpeg',quality:78,fullPage:true,animations:'disabled'});
  await snapshot(page,key,entry,device,lang);
  const links=await page.locator('a[href]').evaluateAll(as=>as.map(a=>({text:a.textContent.trim().slice(0,100),href:a.getAttribute('href'),target:a.getAttribute('target')})));
  records.set(key,{key,id:entry.id,title:entry.title,group:entry.group,route:entry.url,profile:entry.profile,device,lang,status:'ok',html:`pages/${key}.html`,image:`screens/${key}.jpg`,notes:entry.notes,errors,unexpectedApi:fixture.unexpected,links,overflow:await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth))});
 }catch(error){records.set(key,{key,id:entry.id,title:entry.title,group:entry.group,route:entry.url,profile:entry.profile,device,lang,status:'failed',error:error.message.split('\n')[0]});console.log('FAIL',key,error.message.split('\n')[0])}
 finally{await ctx.close();completed++;writeFileSync(resolve(OUT,'manifest.json'),JSON.stringify([...records.values()],null,2));if(completed%10===0)console.log(`${completed}/${tasks.length} captured`)}
}}
try{await Promise.all([worker(),worker(),worker()]);}finally{await browser.close()}
let fontCss='';for(const [url,{type,data}]of fontResponses){if(type?.includes('text/css')){let css=data.toString();for(const [font,{data:bytes,type:fontType}]of fontResponses)if(fontType?.includes('font')||font.includes('fonts.gstatic')){const name=createHash('sha256').update(bytes).digest('hex').slice(0,15)+'.woff2';writeFileSync(resolve(OUT,'assets',name),bytes);css=css.split(font).join(name)}fontCss+=css+'\n'}}
if(fontCss)writeFileSync(resolve(OUT,'assets/fonts.css'),fontCss);else if(!existsSync(resolve(OUT,'assets/fonts.css')))writeFileSync(resolve(OUT,'assets/fonts.css'),'/* Font downloads unavailable; system fallback applies. */');
console.log(JSON.stringify({captured:completed,ok:[...records.values()].filter(x=>x.status==='ok').length,failed:[...records.values()].filter(x=>x.status==='failed').map(x=>({key:x.key,error:x.error}))},null,2));
