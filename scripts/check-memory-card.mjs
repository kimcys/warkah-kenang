// Real browser-recorded synthetic media, isolated DOM/HTTP fixtures, no backend writes.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE || 'playwright');
const base=process.env.MEMORY_CARD_BASE||'http://127.0.0.1:5186',out=process.env.MEMORY_CARD_OUT||'/private/tmp/warkah-step04/browser';assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME}),states=[],checks=[];
try{
 const initial=await browser.newContext();const producer=await initial.newPage();await producer.goto(base+'/papan?foundation');
 const recordings=await producer.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=360;canvas.height=450;const ctx=canvas.getContext('2d');let n=0;const draw=()=>{ctx.fillStyle=n%2?'#6b2119':'#b98a3e';ctx.fillRect(0,0,360,450);ctx.fillStyle='#fbf7f0';ctx.font='24px sans-serif';ctx.fillText('Recorded test clip',40,200);n++};draw();const timer=setInterval(draw,100);
  const audio=new AudioContext(),osc=audio.createOscillator(),dest=audio.createMediaStreamDestination();osc.connect(dest);osc.start();await audio.resume();
  const video=new MediaStream([...canvas.captureStream(15).getTracks(),...dest.stream.getAudioTracks()]);
  const record=async(stream,mime)=>{const r=new MediaRecorder(stream,{mimeType:mime}),chunks=[];r.ondataavailable=e=>chunks.push(e.data);const done=new Promise(resolve=>r.onstop=async()=>{const b=new Blob(chunks,{type:mime});const bytes=new Uint8Array(await b.arrayBuffer());let s='';for(const v of bytes)s+=String.fromCharCode(v);resolve(btoa(s))});r.start();setTimeout(()=>r.stop(),2100);return done};
  const [clip,voice]=await Promise.all([record(video,'video/webm;codecs=vp8,opus'),record(dest.stream,'audio/webm;codecs=opus')]);clearInterval(timer);video.getTracks().forEach(t=>t.stop());osc.stop();await audio.close();return{clip,voice};
 });await initial.close();await writeFile(out+'/recorded-clip.webm',Buffer.from(recordings.clip,'base64'));await writeFile(out+'/recorded-voice.webm',Buffer.from(recordings.voice,'base64'));
 for(const width of [390,1440])for(const lang of ['ms','en'])for(const large of [false,true])for(const reduced of [false,true]){
  const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:reduced?'reduce':'no-preference'});await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());await c.route('**/api/**',r=>{throw Error('Unexpected backend request '+r.request().url())});await c.addInitScript(({lang,large})=>{localStorage.setItem('kenang-lang',lang);localStorage.setItem('kenang-text',large?'large':'normal');localStorage.setItem('kenang-sound','off')},{lang,large});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/papan?foundation');await p.locator('.wk-foundation').waitFor();
  await p.evaluate(async({recordings,width})=>{
   const {memoryCard}=await import('/src/lib/memory-card.js'),{snapshotPresentation}=await import('/src/lib/memory-presentation.js');
   const url=(base64,type)=>URL.createObjectURL(new Blob([Uint8Array.from(atob(base64),s=>s.charCodeAt(0))],{type}));
   const clip=url(recordings.clip,'video/webm'),voice=url(recordings.voice,'audio/webm');window.__fixtureUrls=[clip,voice];
   const event={name:'Fixture event 敬茶',dateLabel:'10.11.2026',couple:{first:'Fixture 林',second:'Fixture தமிழ்'},theme:{ink:'#324b37',accent:'#b98a3e',soft:'#d4dfcf',paper:'#FBF7F0'}};
   const caption='A full caption 林 தமிழ்\n'+ 'Kenangan yang indah bersama keluarga dan sahabat. '.repeat(6),subtitles='This is approximate subtitle text, separate from the memory caption. '+ '字幕 '.repeat(12);
   const overlay=document.createElement('canvas');overlay.width=1000;overlay.height=1250;const ox=overlay.getContext('2d');ox.fillStyle='#6b2119';ox.fillRect(0,0,1000,75);const png=overlay.toDataURL();
   const common={name:'Fixture sender 林 தமிழ்',message:caption};
   const records=[{...common,thumb:true,type:'boomerang',mediaUrl:clip,frame:'polaroid',presentation:snapshotPresentation(event,{type:'boomerang'})},{...common,type:'photo',mediaUrl:'/demo-media/cake.webp',frame:'polaroid'}, {...common,type:'strip',mediaUrl:'/demo-media/steps.webp',frame:'strip-film'}, {...common,type:'photo',sample:true,mediaUrl:'/demo-media/garden.webp',frame:'botani',presentation:snapshotPresentation(event,{type:'photo',baked:false})}, {...common,type:'video',mediaUrl:clip,frame:'polaroid',captions:subtitles,presentation:snapshotPresentation(event,{type:'video'})}, {...common,type:'boomerang',mediaUrl:clip,frame:'minimal',presentation:snapshotPresentation(event,{type:'boomerang'})}, {...common,type:'voice',mediaUrl:voice,captions:'Approximate voice transcript'}, {...common,type:'message',frame:'night'}, {...common,type:'video',mediaUrl:clip,frame:'custom',frameOverlayUrl:png,presentation:{...snapshotPresentation(event,{type:'video'}),overlayVersion:'demo-00000000-0000-4000-8000-000000000000'}}, {...common,type:'photo',mediaUrl:'/demo-media/cake.webp',frame:'custom',presentation:snapshotPresentation(event,{type:'photo',baked:false})}];
   const root=document.createElement('main');root.id='memory-fixtures';root.className='wk-ui';root.style.cssText=`padding:24px;display:grid;grid-template-columns:${width===1440?'repeat(3,minmax(0,1fr))':'minmax(0,1fr)'};gap:32px;background:#FBF7F0;`;
   window.__cards=records.map(m=>memoryCard(m,{event,size:m.thumb?"thumb":"full",autoplay:false}));for(const card of window.__cards)root.append(card.el);document.getElementById('app').replaceChildren(root);window.__event=event;window.__records=records;
  },{recordings,width});
  if(large)await p.addStyleTag({content:'html{font-size:200%!important}'});await p.evaluate(()=>document.fonts.ready);
  await p.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.readyState>=2));
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(overflow<=1,`${width}/${lang}/${large}/${reduced} overflow ${overflow}`);
  assert.equal(await p.locator('.wk-memory-frame[data-baked=true] .wk-memory-identity').count(),0);assert.equal(await p.locator('.wk-memory-frame[data-baked=true]').first().evaluate(el=>getComputedStyle(el).padding),'0px');
  assert.equal(await p.locator('.wk-memory-card:not(.is-thumb) .wk-memory-caption').first().innerText(),await p.evaluate(()=>window.__records[1].message));assert.equal(await p.locator('.wk-memory-warning').count(),1);
  const clip=p.locator('.wk-memory-card[data-type=video]').first(),media=clip.locator('video');assert.equal(await media.evaluate(el=>el.paused),true);await p.waitForFunction(()=>!!document.querySelector('.wk-memory-card[data-type=video] video')?.poster);assert.match(await media.getAttribute('poster'),/^blob:/);
  await clip.locator('.wk-memory-transport button').first().click();await p.waitForFunction(()=>document.querySelector('.wk-memory-card[data-type=video] video').currentTime>.15);await clip.locator('.wk-memory-transport button').first().click();assert.equal(await media.evaluate(el=>el.paused),true);
  await clip.locator('.wk-memory-transcript').evaluate(el=>el.open=true);assert.match(await clip.locator('.wk-memory-transcript p').innerText(),/separate from the memory caption/);assert.equal(await clip.locator('.cc').innerText() !== '',true);
  const audio=p.locator('audio');await audio.evaluate(a=>a.play());await p.waitForFunction(()=>document.querySelector('audio').currentTime>.1);await audio.evaluate(a=>a.pause());
  if(!large)await p.screenshot({path:`${out}/${width}-${lang}-${reduced?'reduced':'normal'}.png`,fullPage:true});
  assert.equal(await p.locator('.is-thumb video').evaluate(v=>v.paused),true);assert.equal(await p.locator('.is-thumb .wk-memory-transcript').count(),0);
  assert.deepEqual(errors,[]);states.push({width,lang,text:large?'200% and A+':'normal',reduced,cards:10,overflow,poster:'real clip frame',playPause:true});
  await p.evaluate(()=>window.__cards.forEach(c=>c.dispose()));await c.close();
 }
 checks.push('16 combinations × ten cards: baked/raw stills, strips, video, boomerang, wish, voice and historical/missing custom overlays; native text and full wrapping');
 const c=await browser.newContext({reducedMotion:'reduce'});await c.addInitScript(()=>localStorage.setItem('kenang-lang','en'));const p=await c.newPage();await p.goto(base+'/papan?foundation');await p.locator('.wk-foundation').waitFor();
 await p.evaluate(async({recordings})=>{const {memoryCard}=await import('/src/lib/memory-card.js'),{openMemoryViewer}=await import('/src/lib/memory-viewer.js');const media=URL.createObjectURL(new Blob([Uint8Array.from(atob(recordings.clip),s=>s.charCodeAt(0))],{type:'video/webm'}));const button=document.createElement('button');button.id='opener';button.textContent='Open';button.onclick=()=>window.__viewer=openMemoryViewer({list:[{type:'video',name:'One',frame:'polaroid',mediaUrl:media},{type:'message',name:'Two',message:'Next memory'}],event:{}});document.getElementById('app').replaceChildren(button);button.focus();},{recordings});
 await p.locator('#opener').click();await p.locator('.memory-viewer .wk-memory-card').waitFor();await p.keyboard.press('ArrowRight');assert.match(await p.locator('.mv-counter').innerText(),/2 \/ 2/);await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id),'opener');await c.close();checks.push('manual viewer uses shared card, arrows, Escape and restored focus');
 for(const reduced of [true,false]) {
  const c=await browser.newContext({reducedMotion:reduced?'reduce':'no-preference'}),p=await c.newPage();await p.goto(base+'/papan?foundation');await p.locator('.wk-foundation').waitFor();
  await p.evaluate(async clip=>{const{memoryCard}=await import('/src/lib/memory-card.js');const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(clip),s=>s.charCodeAt(0))],{type:'video/webm'}));window.__activeCard=memoryCard({type:'boomerang',mediaUrl:url,frame:'none'},{autoplay:true,active:true});document.getElementById('app').replaceChildren(window.__activeCard.el);},recordings.clip);
  await p.waitForFunction(()=>document.querySelector('video').readyState>=2);
  if(reduced)assert.equal(await p.locator('video').evaluate(v=>v.paused),true);else await p.waitForFunction(()=>document.querySelector('video').currentTime>.1);
  await c.close();
 }
 checks.push('focused boomerang autoplay is explicit and suppressed under reduced motion; thumbnails stay paused');
 await writeFile(out+'/results.json',JSON.stringify({fixtureOnly:true,backendWrites:false,recordedMedia:true,states,checks},null,2));console.log(JSON.stringify({states:states.length,cards:states.length*10,checks,out}));
}finally{await browser.close()}
