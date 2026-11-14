// Actual browser IndexedDB and local WebPs; isolated synthetic data, no API/Firebase writes.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import(process.env.WARKAH_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.MARKETING_BASE || 'http://127.0.0.1:5180', out = process.env.DEMO_OUT || '/private/tmp/warkah-marketing-refresh-01/demo';
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.WARKAH_CHROME });
const checks = [], contexts = [], errors = [], apiCalls = [];
async function setup(width = 390, reduced = true, lang = 'en', large = false) {
  const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  contexts.push(context);
  await context.addInitScript(({lang,large}) => {
    localStorage.setItem('kenang-lang',lang); localStorage.setItem('kenang-sound','off'); localStorage.setItem('kenang-text',large?'large':'normal');
    window.__loadModule = path => import(performance.getEntriesByType('resource').find(entry=>new URL(entry.name).pathname===path)?.name || path);
  }, {lang,large});
  await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await context.route('**/api/**', route => { apiCalls.push({ url: route.request().url(), method: route.request().method() }); return route.abort(); });
  const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
  return { context, page };
}
const go = async (page, path) => {
  await page.evaluate(async path => { window.__previousPage=document.getElementById('app').firstElementChild;(await window.__loadModule('/src/main.js')).go(path); }, path);
  await page.waitForFunction(()=>!document.contains(window.__previousPage));
  await page.locator('main:not(.loading)').first().waitFor();
};
const read = (page, variant) => page.evaluate(async demoVariant => (await window.__loadModule('/src/lib/store.js')).getStore().listMemories('demo', { demoVariant }), variant);
const records = page => page.evaluate(() => new Promise((resolve, reject) => {
  const r = indexedDB.open('warkah-kenang',1); r.onerror = () => reject(r.error);
  r.onsuccess = () => { const db = r.result, q = db.transaction('memories').objectStore('memories').getAll(); q.onsuccess = () => { db.close(); resolve(q.result); }; q.onerror = () => reject(q.error); };
}));
async function wish(page, name, message) {
  const choice = page.getByRole('button', { name: /Write a wish/ });
  if (await choice.count()) await choice.click();
  await page.locator('input[autocomplete=name]').fill(name);
  await page.locator('textarea').first().fill(message);
}
try {
  const { page, context } = await setup();
  await page.goto(base + '/papan?foundation');
  await page.locator('.wk-foundation').waitFor();
  await page.evaluate(async () => {
    const oldFiles = ['hero','couple-1','couple-2','couple-3','family-1','family-2','family-3','decor','venue-1','venue-2','reception-1','reception-2'];
    const rows = ['baju-melayu-dress','suit-dress'].flatMap(variant => oldFiles.map((file, i) => ({ id: `demo-sample-${variant}-${file}`, slug:'demo', sample:true, variant, type:'photo', name:'Existing guest', message:'Native old caption 林 தமிழ்', status:'approved', createdAt:Date.now()-i*1000, mediaUrl:`/demo-media/malay/${variant}/${file}.webp`, reactions:{'❤️':2}, hearts:2, comments:[{id:'old-comment',name:'Guest',text:'Keep comment',createdAt:1}] })));
    rows.push({ id:'demo-sample-baju-wish-v2',slug:'demo',sample:true,variant:'baju-melayu-dress',type:'message',message:'Old wish',status:'approved',createdAt:1 });
    rows.push({ id:'demo-sample-suit-wish-v2',slug:'demo',sample:true,variant:'suit-dress',type:'message',message:'Old suit wish',status:'approved',createdAt:1 });
    rows.push({ id:'demo-sample-wish-v1',slug:'demo',sample:true,type:'message',message:'Native v1 wish',sampleMessageKey:'Semoga berkekalan hingga ke syurga.',status:'approved',createdAt:1,comments:[{id:'v1-comment',text:'Keep v1'}] });
    rows.push({ id:'legacy-personal',slug:'demo',type:'message',message:'Legacy native 林 தமிழ்',name:'Legacy',status:'pending',createdAt:Date.now() });
    rows.push({ id:'suit-personal',slug:'demo',demoVariant:'suit-dress',type:'message',message:'Personal suit 林 தமிழ்',name:'Suit guest',status:'approved',createdAt:Date.now() });
    rows.push({ id:'outside-demo',slug:'other-event',type:'message',message:'Other event untouched',createdAt:1 });
    rows.push({ id:'__kenang-demo-samples-v2',slug:'__demo_meta' });
    await new Promise((resolve,reject) => { const r=indexedDB.open('warkah-kenang',1);r.onupgradeneeded=()=>r.result.createObjectStore('memories',{keyPath:'id'}).createIndex('slug','slug');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('memories','readwrite');for(const row of rows)tx.objectStore('memories').put(row);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);}; });
  });
  await page.goto(base + '/demo?event=suit-dress&welcome');
  await page.locator('.demo-event-picker').waitFor();
  let suit = await read(page,'suit-dress'), baju = await read(page,'baju-melayu-dress');
  assert.equal(suit.filter(m=>m.sample).length,13);assert.equal(baju.filter(m=>m.sample).length,14);
  assert.equal(baju.find(m=>m.id==='demo-sample-wish-v1').message,'Native v1 wish');
  assert.ok(!suit.some(m=>m.id==='legacy-personal'));assert.ok(!baju.some(m=>m.id==='suit-personal'));
  const repaired = suit.find(m=>m.id==='demo-sample-suit-dress-decor');
  assert.equal(repaired.mediaUrl,'/demo-media/malay/suit-dress/details.webp');
  assert.equal(repaired.message,'Native old caption 林 தமிழ்');assert.equal(repaired.reactions['❤️'],2);
  assert.equal((await page.evaluate(async()=> (await window.__loadModule('/src/lib/store.js')).getStore().listComments('demo','demo-sample-suit-dress-decor')))[0].text,'Keep comment');
  const originalRows=await records(page);
  await page.evaluate(async()=>{const {getStore}=await window.__loadModule('/src/lib/store.js');await Promise.all([getStore().preload('demo'),getStore().preload('demo')]);});
  await page.reload();await page.locator('.demo-event-picker').waitFor();
  assert.equal((await records(page)).length,originalRows.length);
  assert.equal((await records(page)).find(m=>m.id==='outside-demo').message,'Other event untouched');
  checks.push('Real IndexedDB v2 repair preserves sample IDs, native captions, comments/reactions, personal submissions and other-event records; repeat/reload creates no duplicates');
  const photos = [...suit,...baju].filter(m=>m.sample&&m.type==='photo');
  for(const memory of photos){const response=await context.request.get(base+memory.mediaUrl);assert.equal(response.status(),200);assert.match(response.headers()['content-type'],/image\/webp/);}
  await page.evaluate(async urls=>{for(const url of urls){const img=new Image();img.src=url;await img.decode();}},photos.map(m=>m.mediaUrl));
  checks.push('All 24 corrected sample photo URLs return WebP responses and decode in Chromium');
  await page.locator('.demo-event-picker').selectOption('baju-melayu-dress');
  await page.waitForURL(/event=baju-melayu-dress/);
  await page.getByRole('link',{name:'View guest memories',exact:true}).click();
  await page.waitForURL(/\/demo\/wall\?event=baju-melayu-dress/);
  await page.locator('.wk-guest-gallery').waitFor();
  await page.getByRole('link',{name:'Event home',exact:true}).click();
  await page.locator('.demo-event-picker').waitFor();
  await page.locator('.demo-event-picker').selectOption('suit-dress');
  await page.waitForURL(/event=suit-dress/);
  const hrefs = await page.locator('a[href^="/demo"]').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
  assert.ok(hrefs.length);assert.ok(hrefs.every(href=>new URL(href,'https://local.invalid').searchParams.get('event')==='suit-dress'));
  const qrDestination=await page.evaluate(async()=> (await window.__loadModule('/src/lib/events.js')).kenangUrl('demo'));
  assert.equal(new URL(qrDestination).searchParams.get('event'),'suit-dress');
  await page.getByRole('button',{name:'BM',exact:true}).click();
  await page.locator('.demo-event-picker').waitFor();
  assert.equal(await page.locator('.demo-event-picker').inputValue(),'suit-dress');
  assert.equal((await read(page,'suit-dress')).find(m=>m.id==='suit-personal').message,'Personal suit 林 தமிழ்');
  await page.screenshot({path:out+'/390-suit-bm.png',fullPage:true,animations:'disabled'});
  checks.push('Landing/gallery links, pack changes, refresh and language preserve URL context and native user captions');

  const active=await setup(390,false), p=active.page;
  await p.goto(base+'/demo/create?event=suit-dress');
  await wish(p,'Suit draft','Suit native caption 林 தமிழ்');
  await go(p,'/demo/create?event=baju-melayu-dress');
  await wish(p,'Baju draft','Baju native caption');
  await go(p,'/demo/create?event=suit-dress');
  await p.locator('textarea').first().waitFor();
  assert.equal(await p.locator('textarea').first().inputValue(),'Suit native caption 林 தமிழ்');
  assert.equal(await p.locator('input[autocomplete=name]').inputValue(),'Suit draft');
  await p.evaluate(async()=>{
    const store=(await window.__loadModule('/src/lib/store.js')).getStore(),original=store.addMemory.bind(store);window.__calls=[];window.__loseReceipt=true;window.__ceremonies=0;
    new MutationObserver(ms=>{for(const m of ms)for(const node of m.addedNodes)if(node.nodeType===1){if(node.matches('.ps'))window.__ceremonies++;window.__ceremonies+=node.querySelectorAll('.ps').length;}}).observe(document.body,{childList:true,subtree:true});
    store.addMemory=async(...args)=>{window.__calls.push(structuredClone(args[1]));const receipt=await original(...args);if(window.__loseReceipt){window.__loseReceipt=false;throw new TypeError('Lost local receipt response');}return receipt;};
  });
  if(await p.locator('#consent-box').count())await p.locator('#consent-box').check();
  await p.getByRole('button',{name:'Send wish',exact:true}).click();
  await p.locator('.wk-result-page[data-result-state="queued"]').waitFor();
  assert.equal(await p.evaluate(()=>window.__ceremonies),0);
  const queued=await p.evaluate(async()=> (await(await window.__loadModule('/src/lib/outbox.js')).outbox().list('demo'))[0]);
  assert.equal(queued.memory.demoVariant,'suit-dress');
  await go(p,'/demo/create?event=baju-melayu-dress');
  await p.locator('textarea').first().waitFor();
  assert.equal(await p.locator('textarea').first().inputValue(),'Baju native caption');
  await p.evaluate(()=>dispatchEvent(new Event('online')));await p.waitForTimeout(100);
  assert.equal(await p.evaluate(()=>window.__calls.length),1);
  assert.equal(await p.locator('.recovery-item').count(),0);
  await go(p,'/demo/create?event=suit-dress&recovery=1');
  await p.locator('.recovery-item').waitFor();
  await p.evaluate(async()=>{const box=(await window.__loadModule('/src/lib/outbox.js')).outbox(),[entry]=await box.list('demo');await box.add({...entry,retryAt:0});});
  const retry=p.getByRole('button',{name:'Retry submission',exact:true});await retry.waitFor({state:'visible'});await retry.click();
  await p.waitForFunction(()=>document.querySelector('.recovery-item')?.dataset.state==='local');
  const calls=await p.evaluate(()=>window.__calls);
  assert.equal(calls.length,2);assert.equal(calls[0].clientId,calls[1].clientId);
  assert.equal(calls[1].demoVariant,'suit-dress');assert.equal(calls[1].message,'Suit native caption 林 தமிழ்');
  assert.equal((await read(p,'suit-dress')).filter(m=>!m.sample&&m.clientId===calls[0].clientId).length,1);
  assert.ok(!(await read(p,'baju-melayu-dress')).some(m=>m.clientId===calls[0].clientId));
  await p.reload();await p.locator('.recovery-item').waitFor();
  assert.equal(await p.locator('.recovery-item').getAttribute('data-state'),'local');
  checks.push('Pack-specific drafts survive switching; lost local response retains immutable context/caption/client ID, no queued stamp, no wrong-pack automatic retry, one stored memory after manual retry and reload');

  const culture=await setup(1440), c=culture.page;
  for(const variant of ['chinese','indian']){
    await c.goto(base+`/demo?event=${variant}&welcome`);
    await c.locator('.demo-culture-empty').waitFor();
    const open=c.locator('.gl-welcome button');if(await open.count())await open.click();
    assert.equal(await c.locator('img[src*="/demo-media/"],img[src*="/marketing-media/"]').count(),0);
    assert.equal((await read(c,variant)).length,0);
    await c.getByRole('button',{name:'Create a memory',exact:true}).click();
    await wish(c,'Future guest',`Native ${variant} wish 林`);
    if(await c.locator('#consent-box').count())await c.locator('#consent-box').check();
    await c.getByRole('button',{name:'Send wish',exact:true}).click();await c.locator('.ty-status.done').waitFor();
    assert.equal((await read(c,variant)).filter(m=>!m.sample).length,1);
    await c.goto(base+`/demo/slideshow?event=${variant}&preview=1`);await c.locator('.wall-start').waitFor();
    assert.equal(new URL(await c.evaluate(async()=> (await window.__loadModule('/src/lib/events.js')).kenangUrl('demo'))).searchParams.get('event'),variant);
    assert.equal(await c.locator('.ws-photo').count(),0);
    assert.ok(!(await c.locator('.wall-start').getAttribute('style')||'').includes('demo-media'));
  }
  await c.screenshot({path:out+'/1440-indian-venue.png',animations:'disabled'});
  checks.push('Chinese/Indian show no borrowed Malay cover or venue photo; real device-only wishes work with accurate local confirmation');

  const denied=await setup(), d=denied.page;
  await denied.context.addInitScript(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,...rest){if(key==='kenang-demo-variant')throw new DOMException('denied','SecurityError');return set.call(this,key,...rest);};});
  await d.goto(base+'/demo?event=suit-dress');await d.locator('.demo-event-picker').waitFor();
  await d.getByRole('button',{name:'Create a memory',exact:true}).click();await d.locator('.ch-main').waitFor();await d.reload();await d.locator('.ch-main').waitFor();
  assert.equal(new URL(d.url()).searchParams.get('event'),'suit-dress');
  checks.push('Selection persists in real URLs across navigation/reload even when the selection storage key is denied');
  const layouts=[];
  for(const width of [390,1440])for(const lang of ['ms','en'])for(const large of [false,true]){
    const item=await setup(width,true,lang,large),p=item.page;
    for(const variant of ['baju-melayu-dress','suit-dress','chinese','indian']){
      await p.goto(base+`/demo?event=${variant}`);await p.locator('.demo-event-picker').waitFor();
      const open=p.locator('.gl-welcome button');if(await open.count())await open.click();
      if(large)await p.addStyleTag({content:'html{font-size:200%!important}'});
      await p.evaluate(async()=>{
        await document.fonts.ready;
        // Measure settled layout, not the original envelope/font-size transition.
        for(const animation of document.getAnimations())if(Number.isFinite(animation.effect?.getComputedTiming().endTime))try{animation.finish();}catch{}
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      });
      // The original no-cover envelope also completes a timer-driven scroll-roll
      // handoff. Finishing CSS animations alone does not settle that DOM state.
      await p.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth+1,{},{timeout:3000});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}/${lang}/${large}/${variant} horizontal overflow`);
      assert.equal(await p.locator('.demo-event-picker').inputValue(),variant);
      layouts.push({width,lang,large,variant});
    }
  }
  const narrow=await setup(320);await narrow.page.goto(base+'/demo?event=suit-dress');await narrow.page.locator('.demo-event-picker').waitFor();
  assert.ok(await narrow.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  checks.push('32 phone/desktop BM/EN normal/A+/200%-text context layouts and narrow 320px smoke check remain usable without horizontal page overflow');
  assert.deepEqual(apiCalls,[]);assert.deepEqual(errors,[]);
  await writeFile(out+'/results.json',JSON.stringify({base,checks,layouts,apiCalls,errors,storage:'Actual isolated browser IndexedDB/localStorage',receiptLoss:'Injected local store response loss after actual IndexedDB acceptance; no network-backend integration claimed',physicalDevices:false},null,2));
  console.log(JSON.stringify({checks:checks.length,out}));
} catch(error) {
  for(const [index,context] of contexts.entries()) for(const page of context.pages()) {
    console.log(JSON.stringify(await page.evaluate(()=>({url:location.href,text:document.body.innerText.slice(-2200),state:document.querySelector('.wk-result-page')?.dataset.resultState,calls:window.__calls,errors:window.__errors}))));
    await page.screenshot({path:`${out}/failure-${index}.png`,animations:'disabled'}).catch(()=>{});
  }
  throw error;
} finally { for(const context of contexts)await context.close();await browser.close(); }
