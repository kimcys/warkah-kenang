// Actual local app, supplied SVGs and approved WebPs. No transport/customer fixtures.
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { CELEBRATION_STYLES } from '../src/lib/marketing-cultures.js';
const {chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.MARKETING_BASE||'http://127.0.0.1:5180',out=process.env.CULTURAL_OUT||'/private/tmp/warkah-cultural-showcase/browser';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME});
const errors=[],api=[],layouts=[],checks=[],assets=new Set(),contexts=[];
async function setup(width=390,lang='en',motion='reduce',stored=false){
 const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:motion});contexts.push(c);
 await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await c.route('**/api/**',r=>{api.push(r.request().url());return r.abort();});
 await c.addInitScript(({lang,stored})=>{localStorage.setItem('kenang-lang',lang);localStorage.setItem('kenang-sound','off');if(stored)localStorage.setItem('kenang-motion','reduce');window.__gum=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__gum++;throw Error('Unexpected camera request');};},{lang,stored});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return {p,c};
}
const root=p=>p.locator('#weddings');
const culture=(p,id)=>root(p).locator(`[role=tab][data-culture="${id}"]`);
const event=(p,id)=>root(p).locator(`[role=radio][data-event="${id}"]`);
async function decoded(p){await root(p).locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));}
try{
 for(const width of[320,390,1440])for(const lang of['ms','en']){
  const{p,c}=await setup(width,lang);await p.goto(base+'/#weddings');await root(p).locator('.wcs-block').waitFor();await p.evaluate(()=>document.fonts.ready);
  for(const group of CELEBRATION_STYLES){
   await culture(p,group.id).click();
   for(const[id]of group.events){
    await event(p,id).click();await decoded(p);
    assert.equal(await root(p).getAttribute('data-culture'),group.id);assert.equal(await root(p).getAttribute('data-celebration'),id);
    assert.equal(await root(p).locator('.wcs-block').count(),1,'Only active layout is rendered');
    const hiddenFrame=root(p).locator('[data-wcs-frame][hidden]');assert.equal(await hiddenFrame.locator('img').count(),0);
    assert.equal(await root(p).locator('.wcs-photo').count(),group.id==='malay'?3:0);
    assert.equal(await root(p).locator('figcaption').count(),0);
    const link=root(p).locator('a[data-demo]').filter({visible:true}).first();
    assert.equal(await link.getAttribute('href'),`/demo?event=${group.demo}&welcome`);assert.equal(await link.getAttribute('target'),'_blank');
    assert.equal(await event(p,id).getAttribute('aria-checked'),'true');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}/${lang}/${group.id}/${id}: page overflow`);
    for(const img of await root(p).locator('img').evaluateAll(els=>els.map(i=>i.currentSrc)))assets.add(img);
    await root(p).screenshot({path:`${out}/${width}-${lang}-${group.id}-${id}.png`,animations:'disabled',style:'.site-head{visibility:hidden!important}'});
    layouts.push({width,lang,culture:group.id,event:id});
   }
  }
  console.log(JSON.stringify({width,lang,states:8,passed:true}));await c.close();
 }
 checks.push('48 actual-layout cases: all eight states at 320/390/1440 in BM/EN, decoded supplied art/photos, one responsive tree, exact demo targets and no outfit captions');
 const{p,c}=await setup(1440);await p.goto(base+'/#weddings');await root(p).locator('.wcs-photo').first().waitFor();await decoded(p);
 await event(p,'reception').click();await culture(p,'chinese').focus();await p.keyboard.press('ArrowRight');assert.equal(await root(p).getAttribute('data-culture'),'indian');
 await event(p,'ceremony').focus();await p.keyboard.press('End');assert.equal(await root(p).getAttribute('data-celebration'),'reception');
 await culture(p,'chinese').click();await event(p,'banquet').click();await culture(p,'malay').click();assert.equal(await root(p).getAttribute('data-celebration'),'reception');
 await root(p).locator('.wcs-dot[data-dot="4"]').click();
 const button=root(p).locator('.wcs-photo').last(),at=Number(await button.getAttribute('data-photo'));await button.click();
 await p.locator('.memory-viewer').waitFor();assert.equal(await p.locator('.mv-counter').innerText(),`${at+1} / 6`);
 await p.keyboard.press('ArrowRight');assert.equal(await p.locator('.mv-counter').innerText(),`${(at+1)%6+1} / 6`);
 const content=p.locator('.mv-content');await content.dispatchEvent('pointerdown',{clientX:250,clientY:150,pointerId:1});await content.dispatchEvent('pointerup',{clientX:100,clientY:150,pointerId:1});assert.equal(await p.locator('.mv-counter').innerText(),`${(at+2)%6+1} / 6`);
 await p.keyboard.press('Escape');assert.equal(await button.evaluate(e=>e===document.activeElement),true);
 const photo=await root(p).locator('.wcs-dot[aria-pressed=true]').getAttribute('data-dot');
 await p.locator('.site-lang button').filter({hasText:/^BM$/}).click();await p.waitForFunction(()=>document.documentElement.lang==='ms');await root(p).locator('.wcs-photo').first().waitFor();
 assert.equal(await root(p).getAttribute('data-celebration'),'reception');assert.equal(await root(p).locator('.wcs-dot[aria-pressed=true]').getAttribute('data-dot'),photo);
 await culture(p,'chinese').click();assert.equal(await root(p).getAttribute('data-celebration'),'banquet');await culture(p,'indian').click();assert.equal(await root(p).getAttribute('data-celebration'),'reception');
 await p.locator('.site-lang .size').click();assert.equal(await root(p).getAttribute('data-culture'),'indian');
 await p.addStyleTag({content:'html{font-size:200%!important}'});await p.waitForTimeout(100);
 for(const id of['malay','chinese','indian']){await culture(p,id).click();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await decoded(p);}
 assert.equal(await p.evaluate(()=>window.__gum),0);assert.equal(await p.locator('.ps').count(),0);
 checks.push('Keyboard tabs/radios, independent state, exact selected photo, shared viewer arrows/swipe/Escape/focus, photo and event retention after real BM/A+ changes and 200% text');
 for(const stored of[false,true]){
  const n=await setup(390,'en','no-preference',stored);await n.p.goto(base+'/');await root(n.p).locator('.wcs-block').waitFor();
  if(!stored)assert.equal(await root(n.p).getAttribute('data-entered'),'false');
  await root(n.p).locator('.wcs-sentinel').scrollIntoViewIfNeeded();await n.p.waitForFunction(()=>document.querySelector('#weddings').dataset.entered==='true');
  await event(n.p,'reception').click();
  if(stored){assert.equal(await root(n.p).evaluate(e=>e.classList.contains('wcs-rm')),true);assert.equal(await root(n.p).locator('.wcs-fan').evaluate(e=>getComputedStyle(e).animationName),'none');}
  else{
   await n.p.waitForTimeout(500);await event(n.p,'solemnisation').click();assert.equal(await root(n.p).getAttribute('data-motion'),'event');assert.equal(await root(n.p).locator('.wcs-cul').first().evaluate(e=>getComputedStyle(e).animationName),'none');
   const old=await root(n.p).locator('.wcs-block').elementHandle();
   await n.p.evaluate(()=>{for(const id of['chinese','indian','malay','chinese','indian'])document.querySelector(`#weddings [role=tab][data-culture="${id}"]`).click();});
   assert.equal(await root(n.p).getAttribute('data-motion'),'quick');assert.equal(await root(n.p).getAttribute('data-culture'),'indian');
   assert.equal(await old.evaluate(e=>e.getAnimations({subtree:true}).filter(a=>a.playState==='running').length),0);
   await n.p.waitForTimeout(2300);assert.equal(await root(n.p).getAttribute('data-culture'),'indian');
   await n.p.emulateMedia({reducedMotion:'reduce'});await n.p.waitForTimeout(50);assert.equal(await root(n.p).evaluate(e=>e.classList.contains('wcs-rm')),true);
  }
  await n.p.evaluate(async()=>{window.__oldShowcase=document.getElementById('weddings');(await import(document.querySelector('script[type=module][src*="main.js"]').src)).go('/harga');});await n.p.locator('.pricing-page').waitFor();
  await n.p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.equal(await n.p.evaluate(()=>window.__oldShowcase.childElementCount),0);
  await n.c.close();
 }
 checks.push('Normal entry, event-vs-culture sequencing, rapid latest-selection wins and old animation cancellation; stored/OS reduced motion and route teardown');
 // Direct isolated DOM mount exercises immediate destruction before scheduled layout/observation.
 await p.evaluate(async()=>{const {mountCulturalShowcase}=await import('/src/lib/cultural-showcase/index.js');const el=document.createElement('section');el.className='wk-ui';document.querySelector('.wk-market').append(el);const control=mountCulturalShowcase(el,{photos:[]});control.destroy();window.__emptyShowcase=el;});
 await p.waitForTimeout(60);assert.equal(await p.evaluate(()=>window.__emptyShowcase.childElementCount),0);
 checks.push('Destroy-before-first-frame cancels deferred mount without resurrecting detached content');
 // Missing IntersectionObserver and an empty real-photo collection must stay usable.
 const fallback=await p.evaluate(async()=>{
  const {mountCulturalShowcase}=await import('/src/lib/cultural-showcase/index.js');
  const parent=document.querySelector('.wk-market'),el=document.createElement('section');el.className='wk-ui';parent.append(el);
  const Observer=window.IntersectionObserver;window.IntersectionObserver=undefined;
  let control;
  try{control=mountCulturalShowcase(el,{photos:[]});await new Promise(r=>setTimeout(r,60));return {entered:el.dataset.entered,photos:el.querySelectorAll('.wcs-photo').length,empty:el.querySelector('.wcs-empty')?.textContent};}
  finally{control?.destroy();el.remove();window.IntersectionObserver=Observer;}
 });assert.equal(fallback.entered,'true');assert.equal(fallback.photos,0);assert.ok(fallback.empty);
 checks.push('Unavailable observation falls back to a finished usable section; empty photos render truthful text and zero phantom photo controls');
 const failed=await setup();await failed.c.route('**/cultural-showcase/assets/**',r=>r.abort());await failed.c.route('**/marketing-media/**',r=>r.abort());await failed.p.goto(base+'/#weddings');await root(failed.p).locator('.wcs-asset-status:not([hidden])').waitFor();assert.equal(await root(failed.p).locator('a[data-demo]').count(),1);assert.ok(await root(failed.p).locator('.wcs-photo:disabled').count()>0);await culture(failed.p,'chinese').click();assert.equal(await root(failed.p).getAttribute('data-culture'),'chinese');await failed.c.close();
 checks.push('Real failed SVG/photo requests produce truthful visible status and usable navigation/demo, without placeholder photos');
 for(const src of assets){
  if(src.startsWith('data:')){
   assert.match(src,/^data:image\/svg\+xml/);const split=src.indexOf(',');const svg=src.slice(0,split).includes(';base64')?Buffer.from(src.slice(split+1),'base64').toString():decodeURIComponent(src.slice(split+1));assert.match(svg,/<svg/);
  }else{const r=await c.request.get(src);assert.equal(r.status(),200);assert.match(r.headers()['content-type'],/^image\/(svg\+xml|webp)/);}
 }
 const nonexistent=await c.request.get(base+'/missing-cultural-art.svg');assert.ok(nonexistent.status()!==200||!/^image\//.test(nonexistent.headers()['content-type']||''),'SPA HTML must never pass as an image');
 assert.deepEqual(errors,[]);assert.deepEqual(api,[]);await writeFile(out+'/results.json',JSON.stringify({checks,layouts,decodedAssetResponses:assets.size,errors,api,actualLocalUI:true,fixtureTransport:false,physicalDevices:false},null,2));console.log(JSON.stringify({checks:checks.length,layouts:layouts.length,assets:assets.size,out}));
}catch(e){await writeFile(out+'/failure.txt',e.stack||String(e));throw e;}finally{for(const c of contexts)await c.close();await browser.close();}
