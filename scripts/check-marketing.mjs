// Isolated UI fixtures. OTP/order transport below is mocked, never a real payment or session.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { installFixture } from './design-review/fixture.mjs';
const { chromium } = await import(process.env.WARKAH_PLAYWRIGHT_MODULE || 'playwright');
const base=process.env.MARKETING_BASE || 'http://127.0.0.1:5186', out=process.env.MARKETING_OUT || '/private/tmp/warkah-step10/browser';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME});
const states=[], checks=[];
async function setup(profile='couple',width=1440,lang='en',large=false,reduced=false){
 const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:reduced?'reduce':'no-preference'});
 await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await c.addInitScript(({lang,large})=>{localStorage.setItem('kenang-lang',lang);localStorage.setItem('kenang-text',large?'large':'normal');localStorage.setItem('kenang-sound','off');},{lang,large});
 const fixture=await installFixture(c,profile),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));return {c,p,fixture,errors};
}
try{
 const x=await setup();await x.p.goto(base+'/');await x.p.locator('.mk-showcase').waitFor();
 await x.p.locator('.mk-gallery-card').focus();await x.p.keyboard.press('ArrowRight');assert.equal(await x.p.locator('.mk-counter').innerText(),'2 / 3');
 const before=await x.p.locator('.mk-counter').innerText();await x.p.waitForTimeout(600);assert.equal(await x.p.locator('.mk-counter').innerText(),before);
 await x.p.locator('.mk-open').click();await x.p.locator('.memory-viewer').waitFor();await x.p.keyboard.press('ArrowRight');await x.p.keyboard.press('Escape');assert.equal(await x.p.locator('.mk-open').evaluate(e=>e===document.activeElement),true);
 const demo=x.p.locator('.hv-demo');assert.equal(await demo.getAttribute('target'),'_blank');assert.equal(await demo.getAttribute('href'),'/demo?event=suit-dress&welcome');
 await x.p.locator('.mk-tv-stage').scrollIntoViewIfNeeded();await x.p.waitForTimeout(200);await x.p.clock.install();
 const tvBefore=await x.p.locator('.mk-tv-caption').innerText();await x.p.locator('.mk-screen-actions .mk-primary').click();await x.p.clock.runFor(7100);assert.notEqual(await x.p.locator('.mk-tv-caption').innerText(),tvBefore);
 await x.p.locator('.mk-screen-actions .mk-primary').click();const paused=await x.p.locator('.mk-tv-caption').innerText();await x.p.clock.runFor(15000);assert.equal(await x.p.locator('.mk-tv-caption').innerText(),paused);await x.p.clock.resume();
 await x.p.locator('.mk-options summary').click();await x.p.locator('.mk-option-fields select').first().selectOption('galeri');assert.equal(await x.p.locator('.mk-tv-images .wk-memory-card').count(),3);
 checks.push('Manual keyboard sample, shared viewer focus return, explicit TV playback/pause/layout and new-tab populated demo');await x.c.close();
 const price=await setup();await price.p.goto(base+'/harga');await price.p.locator('.plan-card').first().waitFor();assert.equal(await price.p.locator('.wk-plan-two .plan-card').count(),2);
 assert.equal(await price.p.locator('.event-count').count(),0);assert.equal(await price.p.locator('.plan-card.featured').getAttribute('data-plan'),'foto');
 await price.p.getByRole('searchbox').fill('zzzz');assert.equal(await price.p.locator('.fq-empty').isVisible(),true);await price.p.getByRole('searchbox').fill('');
 await price.p.locator('.fq-chip').filter({hasText:'Payment'}).click();await price.p.locator('.fq-item:not([hidden]) .fq-q').first().click();assert.equal(await price.p.locator('.fq-item.open .fq-q').getAttribute('aria-expanded'),'true');
 assert.equal(await price.p.locator('a[href^="https://wa.me/"]').first().getAttribute('target'),'_blank');checks.push('Two current plans without event-count selection, FAQ search/filter/accordion');await price.c.close();
 for(const profile of ['free','upgrade-paid','upgrade-top']){
  const u=await setup(profile);await u.p.goto(base+'/app/upgrade/review-wedding?event=review-akad');await u.p.locator('.wk-owner-shell').waitFor();
  if(profile==='free'){
   const a=u.p.locator('.up-cta');await a.waitFor();const href=await a.getAttribute('href');const message=await u.p.locator('.wk-upgrade-message').inputValue();assert.equal(new URL(href).searchParams.get('text'),message);assert.equal(new URL(href).pathname,'/60100000000');assert.match(message,/ID: review-wedding/);assert.match(message,profile==='free'?/review-event/:/review-event/);
   assert.match(message,/Warkah Premium \(RM79\)/);assert.doesNotMatch(message,/RM99/);
   await u.p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error('blocked'))},configurable:true});});await u.p.locator('.up-copy').click();assert.equal(await u.p.locator('.wk-upgrade-message').evaluate(e=>e===document.activeElement&&e.selectionEnd===e.value.length),true);
  }else await u.p.getByText(profile==='upgrade-paid'?'You already have Premium. No upgrade is needed.':'Your existing Dua Majlis package is retained. Both events and your access stay unchanged.',{exact:true}).waitFor();
  await u.c.close();
 }
 checks.push('Real helper exact WhatsApp message/href, configured API phone, RM79 payable versus RM99 reference, selected event, clipboard fallback, highest package');
 for(const [profile,path,expected] of [['payment-paid','failed','successful'],['payment-pending','success','Confirming'],['payment-unfinished','failed','not complete'],['payment-failed','success','unsuccessful'],['payment-refunded','success','refunded']]){
  const r=await setup(profile);await r.p.goto(base+`/app/billing/${path}?order=review-order`);await r.p.locator('.wk-payment-result').waitFor();assert.match(await r.p.locator('.wk-payment-result').innerText(),new RegExp(expected,'i'));await r.c.close();
 }
 checks.push('Payment outcomes trust order status rather than redirect path');
 for(const width of [390,1440])for(const lang of ['ms','en'])for(const large of [false,true]){
  const l=await setup('free',width,lang,large,large);
  for(const [path,key,ready] of [['/','home','.mk-showcase'],['/harga','pricing','.wk-plan-two'],['/privasi','privacy','.legal-paper'],['/terma','terms','.legal-paper'],['/app/upgrade/review-wedding','upgrade','.up-grid'],['/app/billing/success?order=review-order','payment','.wk-payment-result']]){
   await l.p.goto(base+path);await l.p.locator(ready).waitFor();await l.p.evaluate(()=>document.fonts.ready);if(large)await l.p.evaluate(()=>document.documentElement.style.fontSize='200%');
   const overflow=await l.p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(overflow>1)await l.p.screenshot({path:`${out}/overflow-${width}-${lang}-${key}.png`,fullPage:true});assert.ok(overflow<=1,`${width}/${lang}/${large}/${key} overflow ${overflow}`);assert.deepEqual(l.errors,[]);if(key==='upgrade')assert.ok(await l.p.locator('.up-lb').first().evaluate(e=>e.getBoundingClientRect().width>100),'Comparison labels must wrap at a readable width');
   if(!large&&lang==='en'){await l.p.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,30));}scrollTo(0,0);});await l.p.waitForTimeout(500);}if(!large&&lang==='en')await l.p.screenshot({path:`${out}/${width}-${key}.jpg`,fullPage:true,type:'jpeg',quality:65});states.push({width,lang,large,key,overflow});
  }await l.c.close();
 }
 await writeFile(out+'/results.json',JSON.stringify({fixtureOnly:true,backendWrites:false,checks,layoutStates:states.length,states},null,2));console.log(JSON.stringify({checks:checks.length,layoutStates:states.length,out}));
}finally{await browser.close()}
