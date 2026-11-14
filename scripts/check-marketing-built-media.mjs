// Real built WebP responses and Chromium decode, not SPA status-code checks.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {DEMO_PHOTOS} from '../src/lib/demo-samples.js';
const {chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BUILT_BASE||'http://127.0.0.1:5188',out=process.env.ACCEPTANCE_OUT||'/private/tmp/warkah-marketing-refresh-04/built-media';
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const manifest=JSON.parse(await readFile('src/lib/site-photos.json','utf8'));
const paths=[...Object.values(manifest).flatMap(slot=>slot.sizes.map(s=>'/marketing-media/'+s.file)),...Object.entries(DEMO_PHOTOS).flatMap(([pack,names])=>names.map(n=>`/demo-media/malay/${pack}/${n}.webp`)),...['cake','cover','garden','steps'].map(n=>`/demo-media/${n}.webp`)];
const b=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME}),responses=[],errors=[];
try{
 const c=await b.newContext({viewport:{width:390,height:1000},reducedMotion:'reduce'});
 await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await c.addInitScript(()=>{
  localStorage.setItem('kenang-lang','en');localStorage.setItem('kenang-sound','off');
  window.__shifts=[];try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__shifts.push({value:e.value,recentInput:e.hadRecentInput,time:e.startTime});}).observe({type:'layout-shift',buffered:true});}catch{}
 });
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/');await p.locator('.mk-showcase').waitFor();await p.evaluate(()=>document.fonts.ready);
 for(const path of paths){
  const r=await c.request.get(base+path),bytes=await r.body();
  assert.equal(r.status(),200,path);assert.match(r.headers()['content-type'],/^image\/webp/,path);
  assert.equal(bytes.toString('ascii',0,4),'RIFF',path);assert.equal(bytes.toString('ascii',8,12),'WEBP',path);
  const dimensions=await p.evaluate(async path=>{const i=new Image();i.src=path;await i.decode();return {width:i.naturalWidth,height:i.naturalHeight};},path);
  assert.ok(dimensions.width>0&&dimensions.height>0,path);responses.push({path,bytes:bytes.length,...dimensions});
 }
 const missing=await c.request.get(base+'/marketing-media/does-not-exist.webp');
 assert.ok(missing.status()!==200||!/^image\//.test(missing.headers()['content-type']||''),'A missing asset must not pass the media check as an image');
 await p.locator('#formats').scrollIntoViewIfNeeded();
 const durations=[];for(const mode of ['photo','strip','voice','video']){const start=performance.now();await p.locator(`#format-${mode}-tab`).click();await p.waitForFunction(mode=>document.querySelector('#format-panel').dataset.format===mode,mode);durations.push({mode,controlResponseMs:Math.round(performance.now()-start)});}
 const shifts=await p.evaluate(()=>window.__shifts),nonInput=shifts.filter(s=>!s.recentInput);
 assert.deepEqual(errors,[]);await mkdir(out,{recursive:true});
 const result={builtBase:base,responses,missingAsset:{status:missing.status(),contentType:missing.headers()['content-type'],correctlyRejectedAsImage:true},errors,localProfile:{width:390,reducedMotion:true,layoutShiftSum:nonInput.reduce((n,s)=>n+s.value,0),shifts,durations,note:'One headless local run, warm local disk and external fonts blocked. Not field Core Web Vitals, a Lighthouse score, mobile hardware or recording/encoding latency.'}};
 await writeFile(out+'/results.json',JSON.stringify(result,null,2));console.log(JSON.stringify({images:responses.length,errors,localProfile:result.localProfile,out}));
}finally{await b.close();}
