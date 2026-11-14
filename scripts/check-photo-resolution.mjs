// Checks actual selected raster files at different DPRs, not density-adjusted naturalWidth.
import assert from 'node:assert/strict';import{readFile,mkdir,writeFile}from'node:fs/promises';
const{chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const manifest=JSON.parse(await readFile('src/lib/site-photos.json','utf8'));
const slots=['hands-stage','park-sitting','bw-steps','sofa-kiss','cake','standing'];
const base=process.env.MARKETING_BASE||'http://127.0.0.1:5180',out='/private/tmp/warkah-photo-resolution';await mkdir(out,{recursive:true});
const b=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME}),rows=[],errors=[];
try{for(const width of[390,1440])for(const dpr of[1,2,3]){
 const c=await b.newContext({viewport:{width,height:1000},deviceScaleFactor:dpr,reducedMotion:'reduce'});await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());await c.addInitScript(()=>{localStorage.setItem('kenang-lang','en');localStorage.setItem('kenang-sound','off');});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/#weddings');const section=p.locator('#weddings');await section.locator('.wcs-photo').first().waitFor();
 for(const[index,slot]of slots.entries()){
  await section.locator(`.wcs-dot[data-dot="${index}"]`).click();const opener=section.locator('.wcs-photo[data-slot="0"]');await opener.click();
  const image=p.locator('.memory-viewer img');await image.evaluate(i=>i.decode());
  const actual=await image.evaluate(i=>({displayWidth:i.getBoundingClientRect().width,url:i.currentSrc,sizes:i.sizes}));
  const file=new URL(actual.url).pathname.split('/').at(-1),selected=manifest[slot].sizes.find(s=>s.file===file);assert.ok(selected,`Wrong photo for ${slot}`);
  const highest=manifest[slot].sizes.at(-1).w,needed=Math.min(Math.ceil(actual.displayWidth*dpr),highest);
  assert.ok(selected.w>=needed,`${width}/${dpr}/${slot}: ${selected.w}px delivered, ${needed}px needed`);
  const response=await c.request.get(actual.url);assert.equal(response.status(),200);assert.match(response.headers()['content-type'],/^image\/webp/);
  rows.push({width,dpr,slot,displayWidth:actual.displayWidth,deliveredWidth:selected.w,maximumNativeWidth:highest,url:actual.url});
  if(width===1440&&dpr===2&&index===0)await image.screenshot({path:out+'/desktop-2x-couple.png'});
  await p.keyboard.press('Escape');assert.equal(await opener.evaluate(e=>e===document.activeElement),true);
 }
 await c.close();
}assert.deepEqual(errors,[]);await writeFile(out+'/results.json',JSON.stringify({rows,errors,actualWebPResponses:true,AIEnhancement:false},null,2));console.log(JSON.stringify({cases:rows.length,errors,out}));}finally{await b.close();}
