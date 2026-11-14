// HTTP fixtures + actual browser-local demo storage. Real Worker checks are separate.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {installFixture} from './design-review/fixture.mjs';
const {chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE || 'playwright');
const base=process.env.DASHBOARD_BASE || 'http://127.0.0.1:5186',out=process.env.DASHBOARD_OUT || '/private/tmp/warkah-step03/browser';
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME}),layouts=[],checks=[];
async function setup(profile='couple',width=1440,lang='en',size='normal'){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await context.addInitScript(({lang,size})=>{localStorage.setItem('kenang-lang',lang);localStorage.setItem('kenang-sound','off');localStorage.setItem('kenang-text',size==='large'?'large':'normal')},{lang,size});
 const fixture=await installFixture(context,profile),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));return {context,page,fixture,errors};
}
async function load(p,tab='tetapan',slug='review-event') {await p.goto(`${base}/${slug}/admin?tab=${tab}`);await p.locator('.wk-owner-rail').waitFor();await p.locator('.approval-queue-link:not(:disabled)').waitFor();}
async function measure(p,meta,errors){await p.evaluate(()=>document.fonts.ready);const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(overflow<=1,`${JSON.stringify(meta)} overflow ${overflow}`);assert.deepEqual(errors,[]);layouts.push({...meta,overflow,scriptErrors:0});}
async function open(p,id){const group=p.locator(`#settings-${id}`);await group.evaluate(el=>el.open=true);await group.locator('.settings-content').waitFor();return group;}
try{
 for(const width of [390,1440])for(const lang of ['ms','en'])for(const size of ['normal','large','200']){
  const {context,page,fixture,errors}=await setup('couple',width,lang,size);
  for(const tab of ['tetapan','ringkasan','persediaan','semakan','kuiz','muat']){
   await load(page,tab);if(size==='200')await page.addStyleTag({content:'html {font-size:200%!important}'});
   await measure(page,{width,lang,size,tab},errors);
   if(tab==='tetapan'){
    assert.equal(await page.locator('.settings-section').count(),6);assert.equal(await page.locator('#settings-thanks-input-review-event').getAttribute('maxlength'),'400');
    for(const group of ['submissions','privacy','frames','thanks','screen','couple-photos']){await open(page,group);await measure(page,{width,lang,size,tab,expanded:group},errors);}
    const frames=await open(page,'frames');await frames.locator('.settings-frame-library').evaluate(el=>el.open=true);
    const ids=await frames.locator('[data-frame]').evaluateAll(els=>[...new Set(els.map(el=>el.dataset.frame))]);assert.equal(ids.filter(id=>id.startsWith('strip-')).length,11);assert.ok(ids.includes('polaroid')&&ids.includes('custom'));
    assert.equal(fixture.mutations.length,0,'mounting or expanding cannot save settings');
   }
   if(tab==='semakan'&&width===390&&size==='normal')assert.ok(await page.locator('.rtext').first().evaluate(el=>el.getBoundingClientRect().width)>120,'readable phone review rows');
   if(size==='normal')await page.screenshot({path:`${out}/${width}-${lang}-${tab}.png`,fullPage:true});
  }
  await context.close();
 }
 // Serialized autosave, retained errors, validation, language changes and retry.
 const f=await setup();let hold,started,patches=0,inflight=0,max=0,failFrames=true;
 const gate=new Promise(r=>hold=r),arrival=new Promise(r=>started=r);
 await f.context.route('**/api/events/review-event',async route=>{
  const body=route.request().postDataJSON();if(route.request().method()!=='PATCH')return route.fallback();patches++;inflight++;max=Math.max(max,inflight);
  if(body?.settings?.frames&&failFrames){failFrames=false;started();await gate;inflight--;return route.fulfill({status:503,json:{error:'internal'}})}
  await new Promise(r=>setTimeout(r,30));inflight--;return route.fallback();
 });
 await load(f.page);await open(f.page,'frames');await f.page.locator('[data-frame="marun"] [data-frame-action="toggle"]').click();await arrival;
 await open(f.page,'thanks');await f.page.locator('#settings-thanks-input-review-event').fill('Native 林 தமிழ் '+ 'A long message. '.repeat(20));await f.page.waitForTimeout(650);
 assert.equal(patches,1);hold();await f.page.locator('#settings-frames .settings-save-status[data-state="error"]').waitFor();await f.page.locator('#settings-thanks .settings-save-status[data-state="saved"]').waitFor();
 assert.equal(max,1);assert.equal(f.fixture.wedding.events[0].settings.thanks.startsWith('Native 林 தமிழ்'),true);
 await f.page.locator('.wk-owner-header .lang').getByRole('button',{name:'BM',exact:true}).click();await f.page.waitForFunction(()=>document.documentElement.lang==='ms');
 await open(f.page,'frames');assert.equal(await f.page.locator('.settings-selected-frames [data-frame="marun"]').count(),1);await f.page.locator('#settings-frames .settings-save button').click();await f.page.locator('#settings-frames .settings-save-status[data-state="saved"]').waitFor();
 await open(f.page,'screen');await f.page.locator('#settings-screen .settings-help').evaluate(el=>el.open=true);await f.page.locator('input[type=url]').fill('https://invalid.example/music');await f.page.waitForTimeout(650);const afterInvalid=patches;await f.page.locator('#screen-seconds-review-event').selectOption('10');await f.page.waitForTimeout(100);assert.equal(patches,afterInvalid,'other wall controls cannot save an invalid music draft');
 assert.equal(await f.page.locator('#settings-screen .settings-save-status').getAttribute('data-state'),'invalid');
 await f.page.locator('input[type=url]').fill('https://youtu.be/dQw4w9WgXcQ');await f.page.locator('#screen-seconds-review-event').selectOption('15');await f.page.locator('#settings-screen .settings-save-status[data-state="saved"]').waitFor();assert.ok(patches>afterInvalid);assert.equal(f.fixture.wedding.events[0].settings.wall.seconds,15);
 assert.deepEqual(f.errors,[]);await f.context.close();checks.push('no mount writes, serialized autosave, retained failed frames, independent success, locale retention/retry and music validation');
 // Moderation, actual counts, detail focus/confirmation and no permanent-delete undo.
 const r=await setup();await load(r.page,'semakan');const pendingBefore=await r.page.locator('.wk-owner-sections a[href$="tab=semakan"] .wk-owner-count').innerText();
 await r.page.keyboard.press('j');await r.page.keyboard.press('a');await r.page.locator('.ed-undo:not([hidden])').waitFor();assert.equal(await r.page.locator('.wk-owner-sections a[href$="tab=semakan"] .wk-owner-count').innerText(),String(Number(pendingBefore)-1));
 await r.page.getByRole('button',{name:'Undo Z',exact:false}).click();await r.page.waitForFunction(n=>document.querySelector('.wk-owner-sections a[href$="tab=semakan"] .wk-owner-count')?.textContent===n,pendingBefore);
 await r.page.getByRole('button',{name:/^Private ·/}).click();assert.equal(await r.page.locator('.rrow-item').count(),1);await r.page.locator('.rowmain').click();await r.page.locator('.wk-moderation').waitFor();assert.match(await r.page.locator('.clist').innerText(),/no public comments/);
 await r.page.getByRole('button',{name:'Delete',exact:true}).click();await r.page.locator('.confirm-box').waitFor();assert.match(await r.page.locator('.confirm-box h2').innerText(),/Mak Long/);await r.page.keyboard.press('Escape');assert.equal(await r.page.locator('.wk-moderation').count(),1);await r.page.locator('.wk-moderation-close').click();assert.deepEqual(r.errors,[]);await r.context.close();checks.push('private review separation, keyboard moderation, pending count/undo and named permanent-delete cancellation');
 // Visible selection checkboxes expose the bulk action bar; Quiz keeps its explicit save and draft.
 const bulk=await setup();await load(bulk.page,'semakan');await bulk.page.locator('.rrow-item .check').first().click();await bulk.page.locator('.actionbar').waitFor();await bulk.page.locator('.actionbar').getByRole('button',{name:'Reject',exact:true}).click();await bulk.page.waitForFunction(()=>document.querySelector('.seg')?.textContent.includes('Pending · 3'));await bulk.context.close();checks.push('visible checkbox selection connects to bulk rejection');
 const quiz=await setup('no-quiz');let failQuiz=true;
 await quiz.context.route('**/api/events/review-event',route=>{const body=route.request().postDataJSON();if(body?.settings?.quiz&&failQuiz){failQuiz=false;return route.fulfill({status:503,json:{error:'internal'}})}return route.fallback()});
 await load(quiz.page,'kuiz');await quiz.page.getByRole('button',{name:'+ Add question',exact:true}).click();await quiz.page.locator('.qin').fill('Native question 林 தமிழ்');await quiz.page.getByLabel('Option 1',{exact:true}).fill('One');await quiz.page.getByLabel('Option 2',{exact:true}).fill('Two');assert.equal(quiz.fixture.mutations.length,0);
 await quiz.page.getByRole('button',{name:'Save quiz',exact:true}).click();await quiz.page.locator('.wk-dash-notice').filter({hasText:'Quiz not saved'}).waitFor();assert.equal(await quiz.page.locator('.qin').inputValue(),'Native question 林 தமிழ்');await quiz.page.getByRole('button',{name:'Save quiz',exact:true}).click();await quiz.page.locator('.wk-dash-notice').filter({hasText:'Quiz saved'}).waitFor();assert.equal(quiz.fixture.wedding.events[0].settings.quiz[0].q,'Native question 林 தமிழ்');assert.deepEqual(quiz.errors,[]);await quiz.context.close();checks.push('explicit quiz save, failure recovery and native draft persistence');
 // Free cap counts all stored submissions, not only published public ones.
 const free=await setup('free');await load(free.page);await open(free.page,'couple-photos');assert.equal(await free.page.getByRole('button',{name:'Choose photo',exact:true}).isDisabled(),true);assert.match(await free.page.locator('.wk-couple-cap').innerText(),/3\/3/);await free.context.close();checks.push('free couple-photo action blocked at three total memories');
 // Local demo settings and full PNG lifecycle; no server writes.
 const d=await setup('couple',390);await load(d.page,'tetapan','demo');await open(d.page,'frames');await d.page.locator('[data-frame="marun"] [data-frame-action="toggle"]').click();await d.page.locator('#settings-frames .settings-save-status[data-state="saved"]').waitFor();
 await d.page.reload();await d.page.locator('.wk-owner-rail').waitFor();await open(d.page,'frames');assert.equal(await d.page.locator('.settings-selected-frames [data-frame="marun"]').count(),1);
 const png=await d.page.evaluate(async()=>{const c=document.createElement('canvas');c.width=1000;c.height=1250;const x=c.getContext('2d');x.fillStyle='#6b2119';x.fillRect(0,0,1000,80);return c.toDataURL('image/png').split(',')[1]});
 await d.page.locator('#settings-frames input[type=file]').setInputFiles({name:'demo-frame.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await d.page.getByRole('button',{name:'Replace PNG',exact:true}).waitFor();
 await d.page.reload();await d.page.locator('.wk-owner-rail').waitFor();await open(d.page,'frames');await d.page.getByRole('button',{name:'Replace PNG',exact:true}).waitFor();await d.page.getByRole('button',{name:'Remove',exact:true}).click();await d.page.getByRole('button',{name:'Upload PNG',exact:true}).waitFor();
 await load(d.page,'persediaan','demo');assert.equal(await d.page.locator('[data-setup-focus="test-check"]').isDisabled(),true);assert.equal(d.fixture.mutations.length,0);assert.deepEqual(d.errors,[]);await d.context.close();checks.push('complete demo settings, persistent device-only frames/PNG upload-remove and seeded content cannot complete setup test');
 const results={fixtureOnly:true,realBackend:false,layouts,checks,scriptErrors:0};await writeFile(`${out}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify({layoutStates:layouts.length,checks,out}));
}finally{await browser.close()}
