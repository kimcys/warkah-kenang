import {chromium} from '/Users/hakimchica/.npm/_npx/705bc6b22212b352/node_modules/playwright-core/index.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {installFixture} from './fixture.mjs';

const base='http://127.0.0.1:5180';
const out=resolve(import.meta.dirname,'../../docs/guest-redesign-review');
mkdirSync(resolve(out,'screens'),{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'/Users/hakimchica/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const reports=[],captures=[];
const longCaption='Kenangan bersama keluarga dan sahabat. '+ 'Terima kasih kerana meraikan detik istimewa ini bersama kami. Semoga kenangan ini sentiasa membawa senyuman. '.repeat(3);
try {
 for(const device of ['phone','desktop']) {
  const context=await browser.newContext({viewport:device==='phone'?{width:390,height:844}:{width:1360,height:900},permissions:['camera','microphone'],reducedMotion:'reduce'});
  const fixture=await installFixture(context);
  fixture.wedding.events[0].settings.frames=['polaroid','themed','strip-cream','strip-sage','strip-film','none'];
  await context.addInitScript(()=>{localStorage.setItem('kenang-lang','ms');localStorage.setItem('kenang-sound','off')});
  const page=await context.newPage();page.setDefaultTimeout(10000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const save=async(id,title)=>{await page.evaluate(()=>document.fonts.ready);const overflowPixels=await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));await page.screenshot({path:resolve(out,'screens',`${id}--${device}.jpg`),type:'jpeg',quality:74,fullPage:true,animations:'disabled'});captures.push({id,title,device,overflowPixels,file:`screens/${id}--${device}.jpg`})};
  const cameraReady=()=>page.waitForFunction(()=>document.querySelector('video.cam')?.readyState>=2);
  const report={device};
  await page.goto(base+'/review-event');await page.locator('.gl-body2').waitFor();await save('landing','Guest landing');
  await page.goto(base+'/review-event/create');await page.locator('.ch-main').waitFor();await save('choose','Choose memory type');
  await page.getByRole('button',{name:'Ambil swafoto',exact:true}).click();await cameraReady();await save('photo-camera','Photo camera and shared photo/strip mode bar');
  await page.getByRole('button',{name:'Jalur',exact:true}).click();
  await page.getByRole('button',{name:'Ambil gambar',exact:true}).click();await page.locator('.sb-cell.done').waitFor();
  report.stripShotsBeforeFrameChange=await page.locator('.sb-cell.done').count();await save('strip-one-shot','Strip after its first captured photo');
  await page.getByRole('button',{name:'Bingkai seterusnya',exact:true}).click();
  report.stripShotsAfterFrameChange=await page.locator('.sb-cell.done').count();
  assert.equal(report.stripShotsBeforeFrameChange,1);assert.equal(report.stripShotsAfterFrameChange,0);
  await save('strip-frame-changed','Changing strip paper clears the captured photo');
  await page.getByRole('button',{name:'6 gambar',exact:true}).click();
  await page.getByRole('button',{name:'Grid 3 × 2',exact:true}).click();await save('strip-six-layout','Six-photo strip layout controls');
  await page.getByRole('button',{name:'Gambar',exact:true}).click();
  const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Muat naik',exact:true}).click();
  await (await chooser).setFiles(resolve('public/demo-media/garden.webp'));
  await page.locator('.caption-photo img').waitFor();
  await page.locator('textarea').fill(longCaption.slice(0,400));await save('photo-caption','Photo editor with full caption preview');
  await page.getByRole('button',{name:'Kembali',exact:true}).click();await page.locator('.ch-main').waitFor();
  const stripChooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:/Muat naik gambar/}).click();
  await (await stripChooser).setFiles(['garden','cake','steps'].map(n=>resolve(`public/demo-media/${n}.webp`)));
  await page.locator('.caption-photo img').waitFor();await page.locator('textarea').fill('Tiga gambar, satu kenangan bersama keluarga.');
  await page.getByRole('tab',{name:'Susun',exact:true}).click();await page.getByRole('button',{name:'Satu besar di kiri',exact:true}).click();
  await page.locator('.caption-preparing').filter({hasText:'Menyediakan gambar…'}).waitFor({state:'hidden'}).catch(()=>{});
  await save('strip-editor','Strip editor: layout, frame and caption');
  await page.getByRole('button',{name:'Kembali',exact:true}).click();
  await page.getByRole('button',{name:/Boomerang/}).click();await cameraReady();
  report.boomerangModeButtons=await page.locator('.modetabs button').count();assert.equal(report.boomerangModeButtons,0);
  await save('boomerang-camera','Boomerang camera lacks the shared mode bar and frame picker');
  await page.getByRole('button',{name:'Ambil boomerang',exact:true}).click();await page.locator('h1').filter({hasText:'Pratonton boomerang'}).waitFor({timeout:20000});
  const boom=await page.locator('video.clip').evaluate(async v=>{const b=await(await fetch(v.src)).blob();return {type:b.type,bytes:b.size}});report.boomerang=boom;assert(boom.bytes>0);
  await save('boomerang-preview','Playable boomerang preview');
  await page.getByRole('button',{name:'Seterusnya',exact:true}).click();await page.locator('textarea').first().fill('Boomerang bersama sahabat.');
  report.boomerangLiveCaption=await page.locator('.caption-preview').count();await save('boomerang-compose','Boomerang caption entry without a live captioned card');
  await page.goto(base+'/review-event/create');await page.getByRole('button',{name:/Video ringkas/}).click();await cameraReady();
  report.videoModeButtons=await page.locator('.modetabs button').count();assert.equal(report.videoModeButtons,0);
  await save('video-camera','Video camera lacks the shared mode bar and frame picker');
  await page.getByRole('button',{name:'Mula rakam',exact:true}).click();await page.waitForTimeout(1300);await page.getByRole('button',{name:'Mula rakam',exact:true}).click();
  await page.locator('h1').filter({hasText:'Pratonton video'}).waitFor({timeout:20000});await save('video-preview','Playable recorded video preview');
  const clip=await page.locator('video.clip').evaluate(async v=>{const b=await(await fetch(v.src)).blob();return {type:b.type,bytes:b.size,url:v.src}});report.video={type:clip.type,bytes:clip.bytes};assert(clip.bytes>0);
  await page.getByRole('button',{name:'Seterusnya',exact:true}).click();await page.locator('textarea').first().fill('Ucapan ringkas daripada kami.');await page.locator('textarea').nth(1).fill('Ini sari kata yang berasingan daripada kapsyen kenangan.');
  report.videoLiveCaption=await page.locator('.caption-preview').count();await save('video-compose','Video caption and separate subtitle entry');
  // Keep the same document alive: this fixture wall can use the real clip recorded above.
  const blobData=await page.evaluate(async u=>{const b=await(await fetch(u)).blob();return Array.from(new Uint8Array(await b.arrayBuffer()))},clip.url);
  await context.route('**/review-audit-clip',r=>r.fulfill({body:Buffer.from(blobData),contentType:clip.type}));
  await context.route('**/api/e/review-event/memories*',r=>r.fulfill({json:{memories:[
   {id:'audit-video',type:'video',name:'Tetamu contoh',message:'Kapsyen klip ini kekal di bawah video.',captions:'Sari kata contoh yang sepatutnya boleh dibaca semasa video dimainkan.',mediaUrl:'/review-audit-clip',status:'approved',createdAt:Date.now(),reactions:{}},
   {id:'audit-photo',type:'photo',name:'Kak Ain',message:longCaption,frame:'polaroid',mediaUrl:'/demo-media/garden.webp',status:'approved',createdAt:Date.now()-1000,reactions:{}}
  ],nextCursor:null}}));
  await page.goto(base+'/review-event/wall');await page.locator('.pr.line').first().waitFor();await save('wall','Guest wall and media-type filters');
  await page.locator('.pr.line').first().click();await page.locator('dialog.memory-viewer').waitFor();
  report.viewerVideoSubtitleOverlays=await page.locator('dialog .cc').count();report.viewerVideoCaption=await page.locator('dialog .memory-caption').innerText();await save('viewer-video','Video memory viewer: message present, subtitle overlay missing');
  await page.getByRole('button',{name:'Seterusnya',exact:true}).click();await save('viewer-long-caption','Manual viewer with a long photo caption');
  await page.keyboard.press('Escape');await page.locator('dialog.memory-viewer').waitFor({state:'detached'});
  await page.getByRole('button',{name:'Tayangan slaid',exact:true}).first().click();await page.locator('.wpl').waitFor();
  report.slideshowMediaCaptionCount=await page.locator('.wpl .memory-caption').count();report.slideshowContainsPhotoCaption=(await page.locator('.wpl').innerText()).includes(longCaption);
  await save('guest-slideshow','Explicit guest autoplay: media captions omitted');await page.keyboard.press('Escape');
  await page.goto(base+'/review-event/quiz');await page.locator('.opts').waitFor();await save('quiz','Guest quiz');
  await page.goto(base+'/review-event/create?recovery');await page.locator('.upload-recovery').waitFor();await save('recovery','Guest upload recovery entry');
  await page.goto(base+'/join');await page.locator('#join-code').waitFor();await save('join','Enter an event code');
  await page.goto(base+'/w/review-couple');await page.locator('.hb-list').waitFor();await save('event-hub','Choose the correct event from a shared celebration link');
  report.pageErrors=errors;report.unexpectedApi=fixture.unexpected;report.fixtureMutations=fixture.mutations;
  reports.push(report);await context.close();
 }
 writeFileSync(resolve(out,'browser-findings.json'),JSON.stringify({method:'Local frontend with intercepted API fixtures and Chrome-generated camera/microphone test streams. No physical device or local-backend media upload verification.',reports,captures},null,2));
 console.log(JSON.stringify({captures:captures.length,reports}));
} finally {await browser.close()}
