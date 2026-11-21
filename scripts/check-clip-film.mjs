// Real decoding/playback. Photographic test WebMs exist only in isolated browser memory.
import assert from 'node:assert/strict';import{mkdir,writeFile}from'node:fs/promises';
const{chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.WARKAH_PREVIEW_URL||'http://127.0.0.1:5190',out=process.env.WARKAH_FILM_EVIDENCE||'/private/tmp/warkah-film-study/pass-1';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.WARKAH_CHROME,args:['--mute-audio']});const results=[];
try{
 const context=await browser.newContext({viewport:{width:390,height:1000}});const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/demo/create?event=suit-dress');await p.getByRole('button',{name:/Nota suara/}).waitFor();
 await p.evaluate(async()=>{
  const{sitePhoto}=await import('/src/lib/site-photos.js');const image=new Image();image.src=sitePhoto('hands-stage').src;await image.decode();window.__testClips={};
  for(const [shape,w,h]of[['portrait',480,720],['landscape',720,480]]){
   const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),stream=c.captureStream(20),chunks=[];
   const draw=()=>{const s=Math.max(w/image.width,h/image.height);x.drawImage(image,(w-image.width*s)/2,(h-image.height*s)/2,image.width*s,image.height*s);};draw();
   const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});recorder.ondataavailable=e=>chunks.push(e.data);const done=new Promise(r=>recorder.onstop=r);recorder.start();const timer=setInterval(draw,50);await new Promise(r=>setTimeout(r,1500));recorder.stop();await done;clearInterval(timer);stream.getTracks().forEach(t=>t.stop());window.__testClips[shape]=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}));
  }
 });
 for(const width of[320,390,1440])for(const type of['video','boomerang'])for(const reduced of[false,true]){
  await p.setViewportSize({width,height:1000});await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
  await p.evaluate(async({type,width})=>{window.__card?.dispose();document.querySelector('#film-test')?.remove();document.querySelector('#app').style.display='none';const{memoryCard}=await import('/src/lib/memory-card.js');const card=memoryCard({type,name:'Tetamu',message:'Kenangan bersama keluarga. 林 தமிழ்',mediaUrl:window.__testClips[width===1440?'landscape':'portrait'],frame:'none'},{event:{couple:{first:'Aiman',second:'Alyana'},name:'Majlis resepsi',dateLabel:'20.11.2026'}});const stage=document.createElement('main');stage.id='film-test';stage.style.cssText='max-width:640px;margin:auto;padding:20px';stage.append(card.el);document.body.append(stage);window.__card=card;},{type,width});
  await p.waitForFunction(()=>window.__card.media.readyState>=2);const film=p.locator('.wk-clip-film');
  assert.equal(await film.getAttribute('data-film-motion'),'still');assert.equal(await p.locator('.wk-memory-transcript').count(),0);
  const ratio=await p.evaluate(()=>window.__card.media.videoWidth/window.__card.media.videoHeight);assert(Math.abs(Number(await film.evaluate(e=>e.style.getPropertyValue('--wk-film-ratio')))-ratio)<.001);
  await p.locator('.wk-memory-transport button').first().click();await p.waitForFunction(()=>window.__card.media.currentTime>.08);
  if(!reduced)await p.waitForFunction(()=>document.querySelector('.wk-clip-film').dataset.filmMotion==='running');
  const anim=await p.locator('.wk-clip-film-belt').first().evaluate(e=>getComputedStyle(e).animationName);assert.equal(anim==='none',reduced);
  if(type==='boomerang')assert(await p.evaluate(()=>window.__card.media.muted&&window.__card.media.loop));
  await p.screenshot({path:`${out}/${width}-${type}-${reduced}.png`,fullPage:true});
  await p.evaluate(()=>window.__card.pause());assert.equal(await film.getAttribute('data-film-motion'),'still');await p.waitForTimeout(70);const matrix=await p.locator('.wk-clip-film-belt').first().evaluate(e=>getComputedStyle(e).transform);await p.waitForTimeout(100);assert.equal(await p.locator('.wk-clip-film-belt').first().evaluate(e=>getComputedStyle(e).transform),matrix);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.evaluate(()=>{window.__card.dispose();window.__card.media.dispatchEvent(new Event('playing'));});assert.equal(await film.getAttribute('data-film-motion'),'still');
  results.push({width,type,reduced,ratio,realPlayback:true,pauseFreezes:true,disposal:true});
 }
 // Use the approved compatible sample to verify real native seek/mute; the old reference MOV is not browser-portable.
 await p.emulateMedia({reducedMotion:'no-preference'});await p.setViewportSize({width:320,height:1000});
 await p.evaluate(async()=>{window.__card.dispose();const{memoryCard}=await import('/src/lib/memory-card.js');window.__card=memoryCard({type:'video',name:'Reference playback check',mediaUrl:'/marketing-samples/'+(await (await fetch('/shared/marketing-samples.json')).json()).video.primary.file,frame:'none'});document.querySelector('#film-test').replaceChildren(window.__card.el);});
 await p.waitForFunction(()=>Number.isFinite(window.__card.media.duration));
 await p.locator('.wk-memory-transport input').evaluate(e=>{e.value=2;e.dispatchEvent(new Event('input',{bubbles:true}));});await p.waitForFunction(()=>Math.abs(window.__card.media.currentTime-2)<.2);
 await p.locator('.wk-memory-transport button').nth(1).click();assert(await p.evaluate(()=>window.__card.media.muted));
 await p.locator('.wk-film-native').click();assert(await p.evaluate(()=>window.__card.media.controls));await p.locator('.wk-film-native').click();assert(!await p.evaluate(()=>window.__card.media.controls));
 await p.evaluate(()=>{document.documentElement.setAttribute('data-reduce-motion','');document.documentElement.style.fontSize='200%';});
 await p.locator('.wk-memory-transport button').first().click();await p.waitForFunction(()=>window.__card.media.currentTime>2.1);
 assert.equal(await p.locator('.wk-clip-film-belt').first().evaluate(e=>getComputedStyle(e).animationName),'none');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:out+'/large-text.png',fullPage:true});
 await p.evaluate(()=>{document.documentElement.removeAttribute('data-reduce-motion');document.documentElement.style.fontSize='';document.querySelector('#film-test').style.marginTop='2000px';scrollTo(0,0);});await p.waitForFunction(()=>document.querySelector('.wk-clip-film').dataset.filmMotion==='still');
 results.push({approvedSamplePlayback:true,seek:true,mute:true,nativeFallback:true,storedReducedMotion:true,largeText:true,offscreen:true});
 await p.evaluate(async()=>{window.__card.dispose();document.querySelector('#film-test').style.marginTop='';scrollTo(0,0);const{openPlayer}=await import('/src/lib/wall-player.js');window.__slides=openPlayer({list:[{id:'test',type:'boomerang',name:'Test clip',mediaUrl:window.__testClips.landscape}],event:{couple:{first:'A',second:'B'}}});});
 await p.locator('.wpl .wk-clip-film').waitFor();await p.waitForFunction(()=>document.querySelector('.wpl video')?.paused===false);assert.equal(await p.locator('.wpl .wk-memory-transport:visible').count(),0);await p.evaluate(()=>{window.__slideMedia=document.querySelector('.wpl video');window.__slides.close();});assert(await p.evaluate(()=>window.__slideMedia.paused));results.push({explicitSlideshow:true,existingTransportRetained:true,closeDisposes:true});
 assert.deepEqual(errors,[]);await writeFile(out+'/results.json',JSON.stringify({results,syntheticTestClips:true,productionMediaAdded:true,physicalPhones:false},null,2));console.log(JSON.stringify({passed:results.length,out}));await context.close();
}finally{await browser.close();}
