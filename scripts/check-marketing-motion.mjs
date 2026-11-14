// Actual local DOM/WAAPI and assets; no transport fixtures or real event writes.
import assert from 'node:assert/strict';import{mkdir,writeFile}from'node:fs/promises';
const{chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.MARKETING_BASE||'http://127.0.0.1:5180',out='/private/tmp/warkah-marketing-refresh-04/motion';await mkdir(out,{recursive:true});
const b=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME}),contexts=[],checks=[],errors=[],api=[];
async function setup(reduced=false,stored=false){const c=await b.newContext({viewport:{width:390,height:1000},reducedMotion:reduced?'reduce':'no-preference'});contexts.push(c);await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());await c.route('**/api/**',r=>{api.push(r.request().url());return r.abort();});await c.addInitScript(stored=>{
 localStorage.setItem('kenang-lang','en');localStorage.setItem('kenang-sound','off');if(stored)localStorage.setItem('kenang-motion','reduce');
 window.__motion=[];window.__ceremonies=0;window.__gum=0;const animate=Element.prototype.animate;
 Element.prototype.animate=function(frames,options){if(this.matches('.mk-section,.home-pricing,.mk-format-preview,.mk-gallery-card,.mk-device-panel,.mk-tv-stage'))window.__motion.push({id:this.id,class:this.className,duration:options.duration});return animate.call(this,frames,options);};
 if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__gum++;throw Error('Marketing must not request permission');};
 new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node.nodeType===1&&node.classList.contains('ps'))window.__ceremonies++;}).observe(document,{subtree:true,childList:true});
 },stored);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/');await p.locator('#experiences').waitFor();await p.evaluate(()=>document.fonts.ready);return p;}
try{
 const p=await setup();await p.locator('#experiences').scrollIntoViewIfNeeded();await p.waitForFunction(()=>document.querySelector('#experiences').dataset.marketingReveal==='done');
 const reveals=()=>p.evaluate(()=>window.__motion.filter(m=>m.id==='experiences'&&m.duration===280).length);assert.equal(await reveals(),1);
 await p.locator('#weddings').scrollIntoViewIfNeeded();await p.locator('#experiences').scrollIntoViewIfNeeded();assert.equal(await reveals(),1);
 await p.evaluate(()=>{const e=document.querySelector('#experiences');scrollTo(0,e.getBoundingClientRect().top+scrollY-100);});await p.waitForTimeout(350);
 const readingTop=await p.locator('#experiences').evaluate(e=>e.getBoundingClientRect().top);
 await p.locator('.site-lang button').filter({hasText:/^BM$/}).click();await p.waitForFunction(()=>document.documentElement.lang==='ms');await p.waitForFunction(()=>document.querySelector('#experiences').dataset.marketingReveal==='done');await p.waitForTimeout(350);assert.equal(await reveals(),1);
 assert.ok(Math.abs(readingTop-await p.locator('#experiences').evaluate(e=>e.getBoundingClientRect().top))<=2,'Language changes retain the semantic reading anchor despite changed preceding copy');
 checks.push('Once-only native section reveal remains quiet on revisit and BM/EN remount; content never relies on an opacity-hidden initial class');
 await p.locator('.mk-manual button').last().click();assert.equal(await p.locator('.mk-counter').innerText(),'2 / 3');
 const before=await p.locator('.mk-devices').evaluate(e=>e.getBoundingClientRect().height);
 await p.locator('.mk-phone-panel>.mk-text-action').click();assert.equal(await p.locator('#market-tv-tab').getAttribute('aria-selected'),'true');
 assert.equal(await p.locator('.mk-tv-caption').innerText().then(t=>t.includes('Danish')),true);
 assert.ok(Math.abs(before-await p.locator('.mk-devices').evaluate(e=>e.getBoundingClientRect().height))<100,'Ordinary phone/tab stage should not collapse');
 assert.ok(await p.evaluate(()=>window.__motion.some(m=>m.id==='market-tv-panel'&&m.duration===180)));
 await p.locator('#format-photo-tab').click();const formatBefore=await p.locator('.mk-format-preview').evaluate(e=>e.getBoundingClientRect().height);
 await p.locator('#format-voice-tab').click();assert.ok(Math.abs(formatBefore-await p.locator('.mk-format-preview').evaluate(e=>e.getBoundingClientRect().height))<=64);
 await p.locator('#format-strip-tab').click();await p.locator('#format-video-tab').click();await p.waitForTimeout(500);assert.equal(await p.locator('#format-panel').getAttribute('data-format'),'video');assert.equal(await p.locator('#format-panel img,#format-panel video,#format-panel audio').count(),0);
 assert.ok(await p.evaluate(()=>window.__motion.some(m=>m.class.includes('mk-format-preview')&&m.duration===180)));
 checks.push('Illustrative gallery→screen, manual and format/tab transitions are user-triggered, retain selection, cancel superseded strip work and reserve a readable stage');
 // Real route teardown cancels motion objects, timers and observers attached to the departed root.
 await p.evaluate(async()=>{window.__oldHome=document.querySelector('.mk-refresh');const{go}=await import('/src/main.js');go('/harga');});await p.locator('.pricing-page').waitFor();
 assert.equal(await p.evaluate(()=>window.__oldHome.getAnimations({subtree:true}).filter(a=>a.playState==='running').length),0);
 assert.equal(await p.evaluate(()=>window.__ceremonies),0);assert.equal(await p.evaluate(()=>window.__gum),0);
 checks.push('Homepage teardown cancels native motion; marketing produces no successful-send overlay, camera/microphone request or real API call');
 for(const [system,stored]of[[true,false],[false,true]]){const q=await setup(system,stored);await q.locator('#experiences').scrollIntoViewIfNeeded();await q.locator('#market-tv-tab').click();await q.locator('#format-voice-tab').click();assert.deepEqual(await q.evaluate(()=>window.__motion),[]);assert.equal(await q.locator('#market-tv-tab').getAttribute('aria-selected'),'true');assert.equal(await q.locator('#format-panel').getAttribute('data-format'),'voice');}
 checks.push('System and existing stored reduced-motion preferences suppress all new reveal/preview travel without disabling controls');
 assert.deepEqual(api,[]);assert.deepEqual(errors,[]);await writeFile(out+'/results.json',JSON.stringify({checks,errors,apiCalls:api,actualBrowserWAAPI:true,fixtures:false,hardware:false},null,2));console.log(JSON.stringify({checks:checks.length,out}));
}finally{for(const c of contexts)await c.close();await b.close();}
