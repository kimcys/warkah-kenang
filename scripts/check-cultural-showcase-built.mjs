// Built app/assets only. No mock receipts or backend/customer writes.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {CELEBRATION_STYLES} from '../src/lib/marketing-cultures.js';
const {chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BUILT_BASE||'http://127.0.0.1:5188',out='/private/tmp/warkah-cultural-showcase/built';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME}),assets=new Set(),errors=[],checks=[];
try{
 for(const width of[390,1440]){
  const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/#weddings');const section=p.locator('#weddings');await section.locator('.wcs-block').waitFor();
  for(const group of CELEBRATION_STYLES){await section.locator(`[role=tab][data-culture="${group.id}"]`).click();for(const[id]of group.events){
   await section.locator(`[role=radio][data-event="${id}"]`).click();
   await section.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
   for(const url of await section.locator('img').evaluateAll(imgs=>imgs.map(i=>i.currentSrc))){assert.ok(url.startsWith(base),'Artwork must be a local cacheable asset, not inlined state payload');assets.add(url);}
   assert.equal(await section.locator('[data-wcs-frame][hidden] img').count(),0);
   checks.push({width,culture:group.id,event:id});
  }}
  for(const url of assets){const r=await c.request.get(url);assert.equal(r.status(),200);assert.match(r.headers()['content-type'],/^image\/(svg\+xml|webp)/);const body=await r.body();if(r.headers()['content-type'].includes('svg'))assert.match(body.toString(),/<svg/);else{assert.equal(body.toString('ascii',0,4),'RIFF');assert.equal(body.toString('ascii',8,12),'WEBP');}}
  const missing=await c.request.get(base+'/assets/missing-cultural-layer.svg');assert.ok(missing.status()!==200||!/^image\//.test(missing.headers()['content-type']||''));
  await c.close();
 }
 assert.deepEqual(errors,[]);assert.equal([...assets].filter(a=>a.endsWith('.svg')).length,108);
 await writeFile(out+'/results.json',JSON.stringify({checks,decodedResponses:assets.size,svgLayers:108,errors,realBuiltAssets:true,backendIntegration:false,hardware:false},null,2));console.log(JSON.stringify({cases:checks.length,decodedResponses:assets.size,svgLayers:108,out}));
}finally{await browser.close();}
