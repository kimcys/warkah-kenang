// Real local images/composition and browser UI. No API writes, media permission or payment.
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import postcss from 'postcss';
const { chromium } = await import(process.env.WARKAH_PLAYWRIGHT_MODULE || 'playwright');
const base=process.env.MARKETING_BASE||'http://127.0.0.1:5180',out=process.env.MARKETING_OUT||'/private/tmp/warkah-marketing-refresh-02';
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);await mkdir(out+'/after',{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME});
const errors=[],apiCalls=[],checks=[],layouts=[],contexts=[];
async function setup(width=390,lang='en',large=false,reduced=true){
 const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:reduced?'reduce':'no-preference'});contexts.push(c);
 await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await c.route('**/api/**',r=>{apiCalls.push(r.request().url());return r.abort();});
 await c.addInitScript(({lang,large})=>{localStorage.setItem('kenang-lang',lang);localStorage.setItem('kenang-text',large?'large':'normal');localStorage.setItem('kenang-sound','off');window.__mediaRequests=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__mediaRequests++;throw Error('Marketing must not request media');};},{lang,large});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return p;
}
const ready=async p=>{await p.locator('.mk-showcase').waitFor();await p.evaluate(()=>document.fonts.ready);};
const tab=(p,id)=>p.locator(`#market-${id}-tab`);
const screen=p=>p.locator('.mk-tv-stage');
try{
 const p=await setup();await p.goto(base+'/');await ready(p);
 assert.deepEqual(await p.locator('.mk-home-main>section, .mk-home-main>.home-pricing').evaluateAll(els=>els.map(e=>e.id)),['hero','how','experiences','formats','setup','weddings','pricing','faq','try']);
 assert.equal(await p.locator('.dticker,.dwall,.dtvs,.wk-example-columns').count(),0);
 assert.equal(await p.locator('.mk-steps li').count(),3);assert.equal(await p.locator('.mk-faq .fq-item').count(),6);
 assert.equal(await tab(p,'wall').getAttribute('aria-selected'),'true');assert.equal(await p.locator('#market-tv-panel').isVisible(),false);
 await p.locator('.mk-manual button').last().click();assert.equal(await p.locator('.mk-counter').innerText(),'2 / 3');
 assert.equal(await p.locator('.mk-excerpt').isVisible(),true);
 const caption=await p.locator('.mk-gallery-card .wk-memory-caption').innerText();assert.ok(caption.endsWith('…'));
 const alt=await p.locator('.mk-gallery-card img').getAttribute('alt');assert.ok(alt.length<150);assert.notEqual(alt,caption);
 const before=await p.locator('.mk-counter').innerText();await p.waitForTimeout(600);assert.equal(await p.locator('.mk-counter').innerText(),before);
 await p.locator('.mk-open').click();await p.locator('.memory-viewer').waitFor();
 assert.ok((await p.locator('.memory-viewer .wk-memory-caption').innerText()).length>caption.length);
 await p.keyboard.press('ArrowRight');assert.equal(await p.locator('.mv-counter').innerText(),'3 / 3');
 await p.keyboard.press('Escape');assert.equal(await p.locator('.mk-open').evaluate(e=>e===document.activeElement),true);
 await p.locator('.mk-gallery-card').focus();await p.keyboard.press('ArrowRight');assert.equal(await p.locator('.mk-counter').innerText(),'1 / 3');
 await p.locator('.mk-gallery-card').dispatchEvent('pointerdown',{clientX:250,clientY:150,pointerId:1});await p.locator('.mk-gallery-card').dispatchEvent('pointerup',{clientX:100,clientY:150,pointerId:1});assert.equal(await p.locator('.mk-counter').innerText(),'2 / 3');
 checks.push('One coherent page; manual phone arrows/keyboard/swipe; explicit excerpts and full shared viewer with Escape/focus return');
 await tab(p,'wall').focus();await p.keyboard.press('ArrowRight');assert.equal(await tab(p,'tv').getAttribute('aria-selected'),'true');assert.equal(await tab(p,'tv').evaluate(e=>e===document.activeElement),true);
 await p.locator('.mk-options summary').click();
 const layout=p.locator('.mk-option-fields select').first(),timing=p.locator('.mk-option-fields select').last();
 await layout.selectOption('meja');assert.equal(await screen(p).getAttribute('data-layout'),'meja');assert.equal(await screen(p).locator('.wk-memory-card').count(),3);
 const tilted=await screen(p).locator('.wk-memory-card').first().evaluate(e=>getComputedStyle(e).transform);assert.notEqual(tilted,'none');
 await layout.selectOption('galeri');assert.equal(await screen(p).locator('.wk-memory-card').first().evaluate(e=>getComputedStyle(e).transform),'none');
 await layout.selectOption('satu');await timing.selectOption('5');
 await screen(p).scrollIntoViewIfNeeded();await p.waitForTimeout(200);
 await p.clock.install();const tvBefore=await p.locator('.mk-tv-caption').innerText();
 await p.clock.runFor(5500);assert.equal(await p.locator('.mk-tv-caption').innerText(),tvBefore);
 await p.locator('.mk-screen-actions .mk-primary').click();await p.clock.runFor(5100);assert.notEqual(await p.locator('.mk-tv-caption').innerText(),tvBefore);
 await p.locator('.mk-screen-actions .mk-primary').click();const paused=await p.locator('.mk-tv-caption').innerText();await p.clock.runFor(10000);assert.equal(await p.locator('.mk-tv-caption').innerText(),paused);
 await p.locator('.mk-screen-actions .mk-primary').click();await tab(p,'wall').click();assert.equal(await p.locator('.mk-screen-actions .mk-primary').getAttribute('aria-pressed'),'false');
 await tab(p,'tv').click();assert.equal(await p.locator('.mk-screen-actions .mk-primary').getAttribute('aria-pressed'),'false');await p.clock.resume();
 await p.locator('.site-lang button').filter({hasText:/^BM$/}).click();await p.locator('#market-tv-tab').filter({hasText:'Skrin majlis'}).waitFor();
 assert.equal(await tab(p,'tv').getAttribute('aria-selected'),'true');assert.equal(await p.locator('.mk-counter').innerText(),'2 / 3');assert.equal(await p.locator('.mk-options').getAttribute('open'),'');assert.equal(await p.locator('.mk-option-fields select').last().inputValue(),'5');
 checks.push('Accessible phone/screen tabs; meaningful three layouts; explicit play/pause and hidden-panel stop; BM/EN retains sample, settings and panel');
 await p.locator('.mk-format-frame select').selectOption('marun');assert.equal(await p.locator('#format-panel .wk-memory-frame').getAttribute('data-frame'),'marun');
 await p.locator('#format-strip-tab').click();await p.locator('#format-panel[data-format=strip] img').waitFor();await p.waitForFunction(()=>document.querySelector('#format-panel img')?.complete);
 assert.ok(await p.locator('#format-panel img').evaluate(img=>img.naturalWidth>0));assert.match(await p.locator('#format-panel img').getAttribute('src'),/^blob:/);
 assert.equal(await p.locator('#format-panel .wk-memory-frame').getAttribute('data-baked'),'true');
 const blob=await p.locator('#format-panel img').getAttribute('src');
 for(const type of ['boomerang','video','voice']){await p.locator(`#format-${type}-tab`).click();assert.equal(await p.locator('#format-panel audio,#format-panel video').count(),0);assert.equal(await p.locator('#format-panel a').getAttribute('target'),'_blank');assert.match(await p.locator('#format-panel a').getAttribute('href'),/\/demo\/create\?event=suit-dress/);}
 await p.locator('#format-photo-tab').focus();await p.keyboard.press('ArrowRight');await p.locator('#format-panel[data-format=strip] img').waitFor();assert.equal(await p.locator('#format-panel img').getAttribute('src'),blob);
 await p.locator('#format-message-tab').click();assert.equal(await p.locator('#format-panel .wk-memory-wish').count(),1);
 await p.locator('.site-lang button').filter({hasText:/^EN$/}).click();await p.locator('#format-panel[data-format=message]').waitFor();assert.equal(await p.locator('#format-panel .wk-memory-wish').count(),1);
 await p.locator('#format-photo-tab').click();assert.equal(await p.locator('.mk-format-frame select').inputValue(),'marun');assert.equal(await p.locator('#format-panel .wk-memory-frame').getAttribute('data-frame'),'marun');
 checks.push('Six canonical format tabs; actual compositor-created strip decodes, is cached and receives no second frame; unavailable clips/voice have honest capture links');
 // Explicit # aliases work on entry, same-page header navigation and browser Back.
 await p.goto(base+'/#tv');await ready(p);assert.equal(await tab(p,'tv').getAttribute('aria-selected'),'true');
 await p.locator('.site-burger').click();await p.locator('.site-menu a[href="/#wall"]').click();assert.equal(await tab(p,'wall').getAttribute('aria-selected'),'true');assert.equal(new URL(p.url()).hash,'#wall');
 await p.goBack();await ready(p);assert.equal(new URL(p.url()).hash,'#tv');
 // Same-document Back can resolve before the asynchronous route mount finishes.
 await p.waitForFunction(()=>document.querySelector('#market-tv-tab')?.getAttribute('aria-selected')==='true');assert.equal(await tab(p,'tv').getAttribute('aria-selected'),'true');
 const original=p.url(),popup=p.waitForEvent('popup');await p.locator('.mk-demo-link a').click();const demo=await popup;await demo.waitForURL('**/demo?event=suit-dress&welcome');assert.equal(p.url(),original);await demo.close();
 checks.push('Legacy #wall/#tv surface routing, same-page history/Back, new-tab populated Suit demo and unchanged source page');
 const d=await setup(1440);await d.goto(base+'/#tv');await ready(d);await screen(d).scrollIntoViewIfNeeded();await d.waitForTimeout(200);
 await d.locator('.mk-screen-actions .mk-primary').click();await d.locator('#weddings').scrollIntoViewIfNeeded();await d.waitForFunction(()=>document.querySelector('.mk-screen-actions .mk-primary').getAttribute('aria-pressed')==='false');
 await screen(d).scrollIntoViewIfNeeded();await d.locator('.mk-screen-actions .mk-primary').click();
 await d.evaluate(()=>{Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
 assert.equal(await d.locator('.mk-screen-actions .mk-primary').getAttribute('aria-pressed'),'false');
 checks.push('Playback stops offscreen and in a hidden browser document and does not silently restart');
 for(const width of [390,1440])for(const lang of ['ms','en'])for(const large of [false,true])for(const reduced of [false,true]){
  const q=await setup(width,lang,large,reduced);await q.goto(base+'/');await ready(q);
  if(large)await q.addStyleTag({content:'html{font-size:200%!important}'});
  if(await q.locator('.hv-panel').getAttribute('data-hs')!=='5')await q.locator('.hv-skip').click();assert.equal(await q.locator('.hv-panel').getAttribute('data-hs'),'5');
  const overflow=await q.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  if(overflow>1)console.log(await q.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,20).map(e=>({cl:e.className,text:e.textContent.slice(0,60),w:e.getBoundingClientRect().width}))));
  assert.ok(overflow<=1,`${width}/${lang}/${large}/${reduced} overflow ${overflow}`);
  if(width===390)await tab(q,'tv').click();await q.locator('.mk-options summary').click();
  assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Expanded venue options must fit');
  assert.ok(await q.evaluate(()=>{const images=[...document.querySelectorAll('.mk-tv-images .wk-memory-card')].map(e=>e.getBoundingClientRect()),caption=document.querySelector('.mk-tv-caption').getBoundingClientRect(),stage=document.querySelector('.mk-tv-stage').getBoundingClientRect();return images.every(image=>image.bottom<=caption.top)&&caption.bottom<=stage.bottom;}),'Venue caption must fit inside the screen below every photo');
  await q.locator('#format-strip-tab').click();await q.locator('#format-panel img').waitFor();
  assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Strip explorer must fit');
  // Load actual lazy crops for screenshots and verify every rendered image decodes.
  await q.evaluate(async()=>{for(const img of document.images){img.loading='eager';if(img.src)await img.decode();}});
  assert.equal(await q.evaluate(()=>window.__mediaRequests),0);
  const key=`${width}-${lang}-${large?'large':'normal'}-${reduced?'reduced':'motion'}`;
  if(!large){await q.evaluate(()=>scrollTo(0,0));await q.screenshot({path:`${out}/after/${key}-page.png`,fullPage:true});await q.locator('#experiences').screenshot({path:`${out}/after/${key}-showcase.png`,style:'.site-head{visibility:hidden!important}'});}
  layouts.push({width,lang,large,reduced,overflow});await q.context().close();
 }
 const narrow=await setup(320);await narrow.goto(base+'/');await ready(narrow);assert.ok(await narrow.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 checks.push('16 phone/desktop BM/EN A+/200%-text normal/reduced layouts plus 320px smoke; actual visible image decodes and no camera/microphone requests');
 const baseline=JSON.parse(await readFile('/private/tmp/warkah-marketing-refresh-02/before/results.json','utf8'));
 // Sales source changed deliberately in Step 3. Keep immutable animation/photo
 // hashes here; assert the current prices explicitly rather than old source text.
 // Photo derivatives/manifest were deliberately upgraded for Retina delivery;
 // source placement and content hashes have their own marketing-photo test.
 const stable=['src/lib/hero-open.js','src/lib/envelope.js','src/lib/postmark-send.js'];
 for(const path of stable)assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'),baseline.hashes[path],path+' must remain unchanged');
 // Preserve the independent removal of the guest OS-dark override. Assert every
 // other original stylesheet node, including all protected animation rules.
 const withoutGuestDarkOverride=source=>postcss.parse(source).nodes.filter(node=>node.type!=='comment'&&!(node.type==='atrule'&&node.name==='media'&&node.params==='(prefers-color-scheme: dark)'&&node.nodes?.every(rule=>rule.selector==='body[data-hall="auto"]'))).map(node=>node.toString().replace(/\s+/g,' ').trim());
 assert.deepEqual(withoutGuestDarkOverride(await readFile('src/style.css','utf8')),withoutGuestDarkOverride(execFileSync('git',['show','HEAD:src/style.css'],{encoding:'utf8'})),'Original stylesheet except the independent guest-dark override must remain unchanged');
 const plans=await p.evaluate(async()=>{const{PRICING}=await import('/src/lib/pricing.js');return PRICING.map(p=>({id:p.id,price:p.priceRM,reference:p.compareAtRM}));});
 assert.deepEqual(plans,[{id:'preview',price:0,reference:null},{id:'foto',price:79,reference:99}]);
 assert.deepEqual(apiCalls,[]);assert.deepEqual(errors,[]);
 await writeFile(out+'/results.json',JSON.stringify({checks,layouts,stableSources:stable,apiCalls,errors,actualLocalImages:true,backendIntegration:false,physicalDevices:false},null,2));
 console.log(JSON.stringify({checks:checks.length,layouts:layouts.length,out}));
}catch(error){for(const[i,c]of contexts.entries())for(const p of c.pages())await p.screenshot({path:`${out}/failure-${i}.png`,fullPage:true}).catch(()=>{});throw error;}
finally{for(const c of contexts)await c.close();await browser.close();}
