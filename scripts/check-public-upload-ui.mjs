// Isolated component fixtures; the cassette recording check covers a real local demo submission.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.WARKAH_PREVIEW_URL||'http://127.0.0.1:5190';
const out='/private/tmp/warkah-public-upload-ui';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.WARKAH_CHROME,args:['--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const results=[];
try {
 const page=await browser.newPage({viewport:{width:390,height:900}});
 await page.goto(base+'/demo/create?event=suit-dress');await page.getByRole('button',{name:/Nota suara/}).waitFor();
 for(const type of ['photo','strip','message','voice','video','boomerang']) {
  await page.evaluate(async type=>{
   window.__review?.dispose();document.querySelector('#upload-test')?.remove();
   const {memoryReview}=await import('/src/lib/memory-review.js');const {h}=await import('/src/lib/dom.js');
   const box=h('input',{type:'checkbox','aria-label':'Consent'}),top=h('label',{},box,'Consent');
   document.querySelector('#app').style.display='none';
   const original={type,name:'Guest',message:'Keep my message',captions:'Old transcript',private:true,frame:'polaroid'};
   window.__original=original;window.__sent=null;
   const view=memoryReview({memory:original,blob:type==='message'?null:new Blob(['fixture'],{type:type==='voice'?'audio/wav':'video/webm'}),event:{couple:{first:'A',second:'B'},name:'Fixture'},frames:['polaroid','none'],consent:{box,top,ok:()=>box.checked},onChange:v=>window.__changed=v,onSend:v=>window.__sent=v,onBack:()=>{},onLanguage:()=>{}});
   view.el.id='upload-test';document.body.append(view.el);window.__review=view;
  },type);
  const root=page.locator('#upload-test');
  assert.equal(await root.locator('textarea').count(),1);
  assert.equal(await root.locator('input[type=checkbox]').count(),1);
  assert(!/Untuk pengantin sahaja|Transkrip|Sari kata|For the couple only|Transcript/.test(await root.innerText()));
  if(['video','boomerang'].includes(type)) {
   assert.equal(await root.locator('select').count(),0);
   assert.equal(await root.locator('.wk-memory-frame').getAttribute('data-frame'),'none');
  }
  const send=root.locator('.wk-review-send');assert(await send.isDisabled());
  await page.getByRole('checkbox',{name:'Consent',exact:true}).check();assert(await send.isEnabled());await send.click();
  const values=await page.evaluate(()=>({sent:window.__sent,original:window.__original}));
  assert.equal(values.sent.private,false);assert.equal(values.sent.message,'Keep my message');
  if(['voice','video','boomerang'].includes(type))assert.equal(values.sent.captions,'');
  assert.equal(values.original.private,true);assert.equal(values.original.captions,'Old transcript');
  await page.screenshot({path:`${out}/${type}.png`,fullPage:true});results.push({type,public:true,consentRequired:true,controlsRemoved:true});
 }
 const context=await browser.newContext({permissions:['camera','microphone'],viewport:{width:390,height:900}});
 await context.addInitScript(()=>{localStorage.setItem('kenang-lang','ms');localStorage.setItem('kenang-sound','off');});
 const camera=await context.newPage();await camera.goto(base+'/demo/create?event=suit-dress');
 await camera.getByRole('button',{name:'Ambil swafoto',exact:true}).click();
 for(const mode of ['video','boomerang','video']) {
  await camera.locator(`#capture-mode-${mode}`).click();
  await camera.waitForFunction(mode=>document.querySelector('.wk-capture')?.dataset.mode===mode,mode);
  assert.equal(await camera.locator('.wk-capture-mat').getAttribute('data-frame'),'none');
  assert.equal(await camera.locator('[data-tool=frame]:visible').count(),0);
 }
 results.push({liveDemoCamera:true,syntheticHardware:true,clipSwitchingUnframed:true});await context.close();
 await writeFile(out+'/results.json',JSON.stringify({results,componentFixtures:true,backendWrites:0,physicalPhones:false},null,2));console.log(JSON.stringify({passed:results.length,out}));
} finally {await browser.close();}
