// Local UI/assets and actual Chromium media APIs; synthetic camera, isolated HTTP fixtures, no backend writes.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {installFixture} from './design-review/fixture.mjs';
const {chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.WARKAH_PREVIEW_URL||'http://127.0.0.1:5190',out=process.env.WARKAH_CAPTURE_EVIDENCE||'/private/tmp/warkah-capture-step02/phone';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.WARKAH_CHROME,headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const checks=[],errors=[];
const ready=p=>p.waitForFunction(()=>!document.querySelector('.wk-capture-shutter')?.disabled&&document.querySelector('.wk-capture video')?.readyState>=2);
const noOverflow=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
async function session(p){return p.evaluate(async()=>{const url=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/lib/capture-session.js').name;const {captureSession}=await import(url);const s=captureSession('review-event',{});return {mode:s.mode,shots:s.drafts.strip?.shots?.map(s=>s.id)||[],caption:s.drafts.strip?.message};});}
async function setup(width,lang,large=false){
 const c=await browser.newContext({viewport:{width,height:900},permissions:['camera','microphone'],reducedMotion:'reduce'});
 await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await c.addInitScript(({lang,large})=>{localStorage.setItem('kenang-lang',lang);localStorage.setItem('kenang-sound','off');localStorage.setItem('kenang-text',large?'large':'normal');},{lang,large});
 const f=await installFixture(c);f.wedding.events[0].settings.frames=['polaroid','none',...['pos-udara','warta-pengantin','pas-pelepasan','tiket-wayang','filem-negatif','tayangan-perdana','lagu-kita','polaroid'].map(s=>'strip-'+s+'-v1')];
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/review-event/create');await p.getByRole('button',{name:lang==='ms'?'Ambil swafoto':'Take a selfie',exact:true}).click();await ready(p);return{c,p};
}
try{
 for(const width of [320,390,1440])for(const lang of ['ms','en']){
  const{c,p}=await setup(width,lang);await noOverflow(p);
  const shutterPositions=[];
  for(const mode of ['photo','strip','boomerang','video']){await p.locator('#capture-mode-'+mode).click();await ready(p);assert.equal(await p.locator('.wk-capture').getAttribute('data-mode'),mode);shutterPositions.push(await p.locator('.wk-capture-shutter').evaluate(e=>e.getBoundingClientRect().y+scrollY));const trigger=p.locator('[data-tool=timer]');await trigger.click();const d=p.getByRole('dialog');await d.waitFor();assert.deepEqual(await d.locator('select').first().locator('option').evaluateAll(es=>es.map(e=>e.value)),['video','boomerang'].includes(mode)?['0','3','5']:['0','3','5','10']);await p.keyboard.press('Escape');await d.waitFor({state:'detached'});assert(await trigger.evaluate(e=>e===document.activeElement));await noOverflow(p);}
  assert(Math.max(...shutterPositions)-Math.min(...shutterPositions)<2);
  await p.locator('#capture-mode-strip').click();await ready(p);await p.screenshot({path:`${out}/camera-strip-${width}-${lang}.png`,fullPage:true});
  await p.locator('[data-tool=layout]').click();await noOverflow(p);await p.screenshot({path:`${out}/layout-${width}-${lang}.png`,fullPage:true});await p.keyboard.press('Escape');checks.push(`${width}/${lang}: four modes, timers, sheets/Escape/focus, no page overflow`);await c.close();
 }
 const{c,p}=await setup(390,'en');await p.locator('#capture-mode-strip').click();await ready(p);await p.locator('[data-tool=layout]').click();await p.getByRole('dialog').locator('select').first().selectOption('3');await p.keyboard.press('Escape');
 for(let i=1;i<=2;i++){await p.locator('.wk-capture-shutter').click();await p.waitForFunction(n=>document.querySelectorAll('.wk-capture-shot[data-shot-id]:not([data-shot-id=""])').length===n,i);}
 const ids=(await session(p)).shots;assert.equal(ids.length,2);assert.equal(await p.locator('.wk-capture-live-cell').isVisible(),true);
 await p.locator('[data-tool=frame]').click();await p.getByRole('dialog').getByRole('radio',{name:'Warta Pengantin',exact:true}).click();await p.keyboard.press('Escape');assert.deepEqual((await session(p)).shots,ids);
 await p.locator('[data-tool=layout]').click();await p.getByRole('dialog').locator('select').nth(1).selectOption('3l');await p.keyboard.press('Escape');assert.deepEqual((await session(p)).shots,ids);await p.screenshot({path:out+'/partial-strip.png',fullPage:true});
 await p.locator('[data-tool=more]').click();await p.getByRole('dialog').getByRole('button',{name:'BM',exact:true}).click();await ready(p);assert.deepEqual((await session(p)).shots,ids);
 await p.locator('.wk-capture-shutter').click();await p.waitForFunction(()=>document.querySelectorAll('.wk-capture-shot[data-shot-id]:not([data-shot-id=""])').length===3);await p.locator('.wk-capture-shutter').click();await p.locator('.wk-strip-editor canvas').waitFor();
 const original=await p.locator('[data-shot-id]').evaluateAll(es=>es.map(e=>e.dataset.shotId));await p.locator('input[autocomplete=name]').fill('Tetamu 林 தமிழ்');await p.locator('textarea').fill('Kapsyen sebenar '+ 'kenangan '.repeat(28));
 await p.getByRole('radio',{name:'Pos Udara',exact:true}).click();assert.deepEqual(await p.locator('[data-shot-id]').evaluateAll(es=>es.map(e=>e.dataset.shotId)),original);
 await p.getByRole('button',{name:'Alih gambar 1 lebih kemudian',exact:true}).click();await p.getByRole('button',{name:'Buat asal',exact:true}).click();assert.deepEqual(await p.locator('[data-shot-id]').evaluateAll(es=>es.map(e=>e.dataset.shotId)),original);
 await p.locator('.wk-strip-cell').first().click();await p.getByRole('button',{name:'Ketepikan gambar 1',exact:true}).click();await p.getByRole('button',{name:'Letak semula',exact:true}).click();assert.deepEqual(await p.locator('[data-shot-id]').evaluateAll(es=>es.map(e=>e.dataset.shotId)),original);
 await p.locator('.wk-strip-cell').nth(1).click();await p.getByRole('button',{name:'Ambil gambar 2',exact:true}).click();await ready(p);assert.equal(await p.locator('.wk-capture-grid-cell.active').getAttribute('data-cell'),'1');await p.locator('.wk-capture-shutter').click();await p.locator('.wk-strip-editor canvas').waitFor();const retaken=await p.locator('.wk-strip-cell').evaluateAll(es=>es.map(e=>e.dataset.shotId));assert.equal(retaken[0],original[0]);assert.equal(retaken[2],original[2]);assert.notEqual(retaken[1],original[1]);await p.getByRole('button',{name:'Buat asal',exact:true}).click();assert.deepEqual(await p.locator('[data-shot-id]').evaluateAll(es=>es.map(e=>e.dataset.shotId)),original);
 await p.screenshot({path:out+'/strip-editor.png',fullPage:true});await p.getByRole('button',{name:'Semak kenangan',exact:true}).click();await p.locator('.wk-memory-review-page').waitFor();assert((await p.locator('.wk-review-fields textarea').first().inputValue()).startsWith('Kapsyen sebenar'));assert.equal(await p.locator('.wk-review-fields textarea').first().getAttribute('maxlength'),'400');await noOverflow(p);await p.screenshot({path:out+'/review.png',fullPage:true});
 await p.getByRole('button',{name:'Kembali',exact:true}).click();await p.locator('.wk-strip-editor canvas').waitFor();await p.waitForTimeout(150);assert.equal(await p.getByRole('alertdialog').count(),0,'review Back must not treat the click event as a new strip count');assert((await p.locator('textarea').inputValue()).startsWith('Kapsyen sebenar'));assert.deepEqual(await p.locator('[data-shot-id]').evaluateAll(es=>es.map(e=>e.dataset.shotId)),original);
 await p.setViewportSize({width:320,height:900});await p.addStyleTag({content:'html{font-size:200%!important}'});await noOverflow(p);assert(await p.locator('.wk-strip-header h1').evaluate(e=>e.getBoundingClientRect().width>=190),'large-text editor heading must not collapse into a narrow column');await p.screenshot({path:out+'/editor-320-200.png',fullPage:true});await c.close();checks.push('Partial strip active cell; frame/layout/language changes preserve sources; reorder/undo/set-aside/put-back; caption and actual design survive review/back; 320/200% editor');
 const large=await setup(320,'en',true);await large.p.addStyleTag({content:'html{font-size:200%!important}'});await noOverflow(large.p);await large.p.locator('[data-tool=more]').click();await noOverflow(large.p);await large.p.screenshot({path:out+'/camera-more-320-large-200.png',fullPage:true});await large.c.close();checks.push('320/A+/200% camera and More sheet are reachable without page overflow');
 assert.deepEqual(errors,[]);await writeFile(out+'/results.json',JSON.stringify({checks,syntheticCamera:true,mockedHTTP:true,backendWrites:false,errors},null,2));console.log(JSON.stringify({checks,out}));
}finally{await browser.close();}
