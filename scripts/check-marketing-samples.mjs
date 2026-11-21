import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.WARKAH_PREVIEW_URL||'http://127.0.0.1:5191';
const out=process.env.WARKAH_SAMPLE_EVIDENCE||'/private/tmp/warkah-marketing-media-study/browser';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.WARKAH_CHROME,args:['--mute-audio']});
const results=[];
try{
 for(const {width,lang,reduced} of [{width:320,lang:"en",reduced:true},{width:390,lang:"ms",reduced:false},{width:1440,lang:"en",reduced:false}]){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:reduced?'reduce':'no-preference'}),p=await context.newPage(),requests=[],errors=[];
 await context.addInitScript(lang=>localStorage.setItem('kenang-lang',lang),lang);
 p.on('request',r=>{if(r.url().includes('/marketing-samples/'))requests.push(r.url());});p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base);await p.locator('#formats').waitFor();
 assert.equal(requests.length,0,'Initial homepage does not fetch playable samples');
 for(const type of ['voice','video','boomerang','message']){
 await p.locator(`#format-${type}-tab`).click();await p.locator('#formats').scrollIntoViewIfNeeded();
 const card=p.locator('#formats .wk-memory-card');await card.waitFor();
 if(type==='message')assert(await card.locator('.wk-wish-text').isVisible());
 else{
 const media=card.locator(type==='voice'?'audio':'video');
 assert.equal(await media.evaluate(e=>e.preload),'none');assert(await media.evaluate(e=>e.paused));
 assert(!requests.some(url=>/\.(mp4|m4a|opus)$/.test(url)&&url.includes(type==='voice'?'voice.':type+'.')),'Selected sample does not preload media before Play');
 assert(type==='voice'?await card.locator('.wk-cassette-player').count():await card.locator('.wk-clip-film').count());
 const played=card.locator(type==='voice'?'.wk-cassette-play':'.wk-memory-transport button').first();
 await played.click();await p.waitForFunction(type=>{const e=document.querySelector(`#formats ${type==='voice'?'audio':'video'}`);return e&&!e.paused&&e.currentTime>.1;},type);
 if(type==='boomerang')assert(await media.evaluate(e=>e.muted&&e.loop));
 await played.click();assert(await media.evaluate(e=>e.paused));
 await played.click();await p.waitForTimeout(150);await p.locator('#how').scrollIntoViewIfNeeded();await p.waitForTimeout(350);assert(await media.evaluate(e=>e.paused),'offscreen playback pauses');
 await p.locator('#formats').scrollIntoViewIfNeeded();
 }
 await p.locator('#formats').screenshot({path:`${out}/${width}-${type}.png`});
 if(type==='video'){
 const open=p.locator('#formats .mk-text-action');await open.click();await p.waitForTimeout(200);await p.keyboard.press('Escape');await p.waitForTimeout(100);assert(await open.evaluate(e=>document.activeElement===e),'Viewer returns focus');
 }
 results.push({width,lang,reduced,type,actualPlayback:type!=='message',offscreenPause:type!=='message'});
 }
 assert.deepEqual(errors,[]);await context.close();
 }
 await writeFile(out+'/results.json',JSON.stringify(results,null,2));console.log(`${results.length} actual local UI cases passed; real audio/video decoded with browser audio muted.`);
}finally{await browser.close();}
