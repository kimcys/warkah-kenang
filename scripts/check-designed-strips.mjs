import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { installFixture } from './design-review/fixture.mjs';
const {chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.WARKAH_PREVIEW_URL||'http://127.0.0.1:5190';
const out=process.env.WARKAH_STRIP_EVIDENCE||'/private/tmp/warkah-designed-strips';
await mkdir(out,{recursive:true});
const manifest=JSON.parse(await readFile('src/lib/site-photos.json','utf8'));
const photoUrls=['print','hands-stage','park-sitting','sofa-kiss'].map(key=>'/marketing-media/'+manifest[key].sizes.at(-1).file);
const browser=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME});
const results={transport:'local UI/assets; mocked owner transport; real browser JPEG encoding',backendWrites:false};
try{
 const context=await browser.newContext({viewport:{width:1760,height:1100},reducedMotion:'reduce'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await context.addInitScript(()=>{localStorage.setItem('kenang-sound','off');localStorage.setItem('kenang-lang','ms');});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/demo?event=suit-dress&welcome');
 results.rendering=await page.evaluate(async photoUrls=>{
   const {drawStrip,fontsReady,strip}=await import('/src/lib/frames.js');
   const {stripDesignReady,stripDesignGeometry,stripTextLines}=await import(performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/lib/strip-designs.js')?.name||'/src/lib/strip-designs.js');
   const {STRIP_DESIGNS}=await import('/src/lib/strip-catalog.js');
   const {STRIP_LAYOUTS}=await import('/src/lib/strip-layouts.js');
   await fontsReady();await stripDesignReady(STRIP_DESIGNS[0].id);
   const event={couple:{first:'Contoh A',second:'Contoh B'},name:'Majlis contoh',dateLabel:'15 November 2026',hashtag:'#Contoh'};
   const colours=['#CC2233','#22AA55','#2244CC','#DDAA22','#AA22CC','#22BBBB'];
   const sources=colours.map(colour=>{const c=document.createElement('canvas');c.width=700;c.height=500;const x=c.getContext('2d');x.fillStyle=colour;x.fillRect(0,0,c.width,c.height);return c;});
   const failures=[],sizes=[];let cellSamples=0;
   for(const design of STRIP_DESIGNS)for(const layout of STRIP_LAYOUTS){
     await stripDesignReady(design.id);
     const args={images:sources.slice(0,layout.count),event,tone:design.id,layout:layout.id};
     const full=drawStrip(args),small=drawStrip({...args,width:460});
     const blob=await new Promise(resolve=>full.toBlob(resolve,'image/jpeg',.88));
     if(!blob||blob.size>3*1024*1024)throw Error('encode/file limit');
     const bitmap=await createImageBitmap(blob),decoded=document.createElement('canvas');decoded.width=bitmap.width;decoded.height=bitmap.height;decoded.getContext('2d').drawImage(bitmap,0,0);bitmap.close();
     sizes.push(blob.size);const geo=stripDesignGeometry(design.id,layout.count,layout.id,event);
     for(const cell of geo.cells){
       const x=cell.x+cell.w/2,y=cell.y+cell.h/2;
       const pixel=(c,s=1)=>[...c.getContext('2d').getImageData(Math.floor(x*s),Math.floor(y*s),1,1).data].slice(0,3);
       const a=pixel(full),b=pixel(small,.46),c=pixel(decoded);
       if(a.some((v,i)=>Math.abs(v-b[i])>3||Math.abs(v-c[i])>12))failures.push({design:design.id,layout:layout.id,a,b,c});
       cellSamples++;
     }
     if(Math.abs(small.height/full.height-.46)>.002)failures.push({design:design.id,layout:layout.id,scale:true});
     full.width=full.height=small.width=small.height=decoded.width=decoded.height=0;
   }
   const photos=await Promise.all(photoUrls.map(async src=>{const i=new Image();i.src=src;await i.decode();return i;}));
   let realPhotoExports=0,maxRealPhotoBytes=0;
   for(const design of STRIP_DESIGNS)for(const layout of STRIP_LAYOUTS){
     const c=drawStrip({images:Array.from({length:layout.count},(_,i)=>photos[i%photos.length]),event,tone:design.id,layout:layout.id});
     const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.88));if(!blob||blob.size>3*1024*1024)throw Error('real_photo_file_limit');
     const bitmap=await createImageBitmap(blob);if(bitmap.width!==c.width||bitmap.height!==c.height)throw Error('real_photo_dimensions');bitmap.close();
     maxRealPhotoBytes=Math.max(maxRealPhotoBytes,blob.size);realPhotoExports++;c.width=c.height=0;
   }
   // A review-only contact sheet, not production markup.
   document.getElementById('app').replaceChildren();document.getElementById('app').style.cssText='max-width:none;width:1760px;overflow:visible';
   const sheet=document.createElement('div');sheet.id='strip-contact';sheet.style.cssText='display:grid;grid-template-columns:repeat(8,200px);gap:14px;padding:20px;background:#DED5C7;align-items:start';
   for(const design of STRIP_DESIGNS){const card=document.createElement('article'),title=document.createElement('h2');title.textContent=design.name;title.style.cssText='font:16px sans-serif;color:#2B1B18;margin:0 0 12px';const count=design.photos;const c=drawStrip({images:Array.from({length:count},(_,i)=>photos[i%photos.length]),event,tone:design.id,layout:count===4?'4v':'3v',width:1000});c.style.cssText='width:200px;height:auto;display:block';card.append(title,c);sheet.append(card);}
   document.getElementById('app').append(sheet);
   // Capture all native-script/long names through draw calls, including missing optional fields and partial slots.
   const cases=[{couple:{first:'林美玲',second:'தமிழ் மணமகள்'},name:'庆典 · திருமணம்'}, {couple:{first:'A'.repeat(60),second:'B'.repeat(60)},name:'Celebration '.repeat(10),hashtag:'#Long'.repeat(15)}, {}];
   const textFailures=[];let textCases=0;
   for(const design of STRIP_DESIGNS)for(const identity of cases){const c=drawStrip({images:[photos[0],null,photos[1]],event:identity,tone:design.id,layout:'3v'});if(!c.height)throw Error('empty case');textCases++;c.width=c.height=0;}
   const ctx=document.createElement('canvas').getContext('2d');ctx.font='28px sans-serif';const native='林美玲தமிழ்மணமகள்'.repeat(5);if(stripTextLines(ctx,native,200).join('')!==native)textFailures.push('lost_graphemes');
   const directExportFailures=[];
   const originalEncode=HTMLCanvasElement.prototype.toBlob;
   try{
     for(const mode of ['empty','large']){
       HTMLCanvasElement.prototype.toBlob=function(callback){callback(mode==='empty'?null:new Blob([new Uint8Array(3*1024*1024+1)]));};
       let error;
       try{await strip({photos:[sources[0].toDataURL()],event,tone:STRIP_DESIGNS[0].id,layout:'1'});}catch(e){error=e.message;}
       if(error!==(mode==='empty'?'empty_render':'image_too_large'))throw Error('direct_export_not_rejected:'+mode);
       directExportFailures.push(mode);
     }
   }finally{HTMLCanvasElement.prototype.toBlob=originalEncode;}
   return {designs:STRIP_DESIGNS.length,layouts:STRIP_LAYOUTS.length,combinations:sizes.length,cellSamples,maxEncodedBytes:Math.max(...sizes),failures,textFailures,textCases,realPhotosDecoded:photos.length,realPhotoExports,maxRealPhotoBytes,directExportFailures};
 },photoUrls);
 assert.deepEqual(results.rendering.failures,[]);assert.deepEqual(results.rendering.textFailures,[]);
 await page.locator('#strip-contact').screenshot({path:out+'/eight-designs.png'});
 // All component styles remain scoped; the static contact sheet is now discarded.
 await context.close();

 const owner=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await owner.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await owner.addInitScript(()=>{localStorage.setItem('kenang-sound','off');});
 const fixture=await installFixture(owner);let patches=0,failSave=false;
 await owner.route('**/api/events/review-event',async route=>{
   if(route.request().method()==='PATCH'){patches++;if(failSave)return route.fulfill({status:500,json:{error:'fixture_failure'}});}
   return route.fallback();
 });
 const p=await owner.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/review-event/admin?tab=tetapan#settings-frames');
 const adoption=p.getByRole('button',{name:'Guna rekaan jalur baharu',exact:true});await adoption.waitFor();
 assert.equal(patches,0);await adoption.click();const dialog=p.getByRole('dialog');
 assert.equal(await dialog.locator('input[type=checkbox]').count(),8);
 await dialog.getByRole('button',{name:'Batal',exact:true}).click();assert.equal(patches,0);
 assert.equal(await adoption.evaluate(el=>el===document.activeElement),true);
 await adoption.click();await dialog.getByRole('checkbox',{name:'Lagu Kita',exact:true}).uncheck();
 failSave=true;await dialog.getByRole('button',{name:'Guna rekaan terpilih',exact:true}).click();
 await p.getByText('Simpanan belum disahkan. Pilihan anda dikekalkan; cuba simpan semula.',{exact:true}).waitFor();
 assert.equal(patches,1);assert.deepEqual(fixture.wedding.events[0].settings.frames,['polaroid','themed','strip-cream','none']);
 failSave=false;const section=p.locator('#settings-frames');await section.getByRole('button',{name:'Cuba simpan semula',exact:true}).click();
 await p.waitForFunction(()=>document.querySelector('#settings-frames .settings-save-status')?.textContent==='Disimpan');
 assert.equal(patches,2);
 const saved=fixture.wedding.events[0].settings.frames;
 assert(saved.includes('strip-pos-udara-v1'));assert(!saved.includes('strip-cream'));assert(!saved.includes('strip-lagu-kita-v1'));
 assert.deepEqual(saved.filter(id=>!id.startsWith('strip')),['polaroid','themed','none']);
 await p.screenshot({path:out+'/owner-desktop.png',fullPage:true});
 results.owner={noWritesOnMountCancel:true,focusReturn:true,explicitApply:true,failureRetainsSaved:true,retry:true,patches,saved};
 // Guest upload uses actual local files and current draft/editor logic; transport is still an isolated fixture.
 await p.goto(base+'/review-event/create');
 const chooser=p.waitForEvent('filechooser');await p.getByRole('button',{name:/Muat naik gambar/}).click();
 await(await chooser).setFiles(photoUrls.slice(0,3).map(url=>'public'+url));
 await p.locator('.wk-strip-editor canvas').waitFor();
 const shots=()=>p.locator('.wk-strip-cell').evaluateAll(els=>els.map(el=>el.dataset.shotId));const before=await shots();
 await p.locator('input[autocomplete=name]').fill('Tetamu 林 தமிழ்');await p.locator('textarea').fill('Kapsyen asli kekal.');
 const paperTab=p.getByRole('tab',{name:'Bingkai & kertas',exact:true});if(await paperTab.isVisible())await paperTab.click();
 const firstPaper=p.getByRole('radio',{name:'Pos Udara',exact:true});await firstPaper.click();
 await p.getByRole('radio',{name:'Warta Pengantin',exact:true}).click();
 assert.deepEqual(await shots(),before);assert.equal(await p.locator('textarea').inputValue(),'Kapsyen asli kekal.');
 await p.getByRole('button',{name:'Semak kenangan',exact:true}).click();await p.locator('.wk-memory-review-page').waitFor();
 const reviewText=await p.locator('.wk-memory-review-page textarea').first().inputValue();assert.equal(reviewText,'Kapsyen asli kekal.');
 results.guest={localPhotoUpload:true,sourceIdentityPreserved:true,captionPreserved:true,reviewUsesRenderedDesign:true};
 await p.screenshot({path:out+'/guest-review-desktop.png',fullPage:true});
 await p.setViewportSize({width:390,height:900});await p.screenshot({path:out+'/guest-review-phone.png',fullPage:true});
 await owner.close();
 const failedAsset=await browser.newContext({viewport:{width:390,height:950},reducedMotion:'reduce'});
 await failedAsset.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await failedAsset.route('**/fonts/strips/unifrakturcook.woff2',r=>r.abort('failed'));
 await failedAsset.addInitScript(()=>{localStorage.setItem('kenang-sound','off');localStorage.setItem('kenang-text','large');});
 const ff=await installFixture(failedAsset);ff.wedding.events[0].settings.frames=['polaroid','strip-warta-pengantin-v1','strip-pos-udara-v1'];
 const fp=await failedAsset.newPage();fp.on('pageerror',e=>errors.push(e.message));
 await fp.goto(base+'/review-event/create');const fc=fp.waitForEvent('filechooser');await fp.getByRole('button',{name:/Muat naik gambar/}).click();await(await fc).setFiles(photoUrls.slice(0,3).map(url=>'public'+url));
 await fp.getByText('Jalur belum dapat disediakan. Draf anda masih disimpan. Cuba lagi.',{exact:true}).waitFor();
 const failedIds=await fp.locator('.wk-strip-cell').evaluateAll(els=>els.map(el=>el.dataset.shotId));
 await fp.getByRole('tab',{name:'Bingkai & kertas',exact:true}).click();await fp.getByRole('radio',{name:'Pos Udara',exact:true}).click();
 await fp.waitForFunction(()=>document.querySelector('.wk-strip-status')?.textContent.startsWith('Pratonton sahaja.'));
 assert.deepEqual(await fp.locator('.wk-strip-cell').evaluateAll(els=>els.map(el=>el.dataset.shotId)),failedIds);
 await fp.locator('input[autocomplete=name]').fill('林美玲 தமிழ்');await fp.locator('textarea').fill('Kapsyen kekal — native text.');
 await fp.screenshot({path:out+'/editor-phone-large.png',fullPage:true});
 await fp.getByRole('button',{name:'EN',exact:true}).click();await fp.waitForFunction(()=>document.documentElement.lang==='en');
 await fp.locator('.wk-strip-editor canvas').waitFor();
 assert.equal(await fp.locator('textarea').inputValue(),'Kapsyen kekal — native text.');
 assert.deepEqual(await fp.locator('.wk-strip-cell').evaluateAll(els=>els.map(el=>el.dataset.shotId)),failedIds);
 await fp.setViewportSize({width:320,height:950});await fp.addStyleTag({content:'html{font-size:200%!important}'});
 assert(await fp.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 await fp.screenshot({path:out+'/editor-320-en-200.png',fullPage:true});
 results.failuresAndText={missingRequiredFontBlocksFalseReady:true,alternativeDesignRecovers:true,sourceIdsPreserved:true,languagePreservesCaption:true,narrow200PercentNoPageOverflow:true};await failedAsset.close();

 const demo=await browser.newContext();let demoWrites=0;
 await demo.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await demo.route('**/api/**',r=>{if(!['GET','HEAD'].includes(r.request().method()))demoWrites++;return r.abort();});
 await demo.addInitScript(()=>{localStorage.setItem('kenang-sound','off');localStorage.setItem('kenang-settings-demo',JSON.stringify({frames:['custom','strip-film','none']}));});
 const dp=await demo.newPage();await dp.goto(base+'/demo/create?event=suit-dress');await dp.locator('.flow').waitFor();
 const demoFrames=await dp.evaluate(async()=>{const{loadEvent}=await import('/src/lib/events.js');return(await loadEvent('demo')).frameIds;});
 assert.deepEqual(demoFrames,['custom','strip-film','none']);assert.equal(demoWrites,0);results.demo={savedLegacyChoicesRetained:true,realWrites:demoWrites};await demo.close();
 assert.deepEqual(errors,[]);results.pageErrors=errors;
 await writeFile(out+'/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{await browser.close();}
