// Local design review only. No production assets or event data are modified.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {CELEBRATION_STYLES} from '../src/lib/marketing-cultures.js';
const {chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.MARKETING_BASE||'http://127.0.0.1:5180';
const out=path.resolve(process.env.CAPTURE_OUT||'docs/ui-review/cultural-showcase-captures');
await mkdir(out,{recursive:true});
const b=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME});
const captures=[],errors=[],api=[];
try{
 for(const width of [1440,390]){
  const c=await b.newContext({viewport:{width,height:1000},reducedMotion:'reduce',deviceScaleFactor:1});
  await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await c.route('**/api/**',r=>{api.push(r.request().url());return r.abort();});
  await c.addInitScript(()=>{localStorage.setItem('kenang-lang','ms');localStorage.setItem('kenang-sound','off');});
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/#weddings');const section=p.locator('#weddings');await section.waitFor();
  await p.evaluate(()=>document.fonts.ready);
  for(const culture of CELEBRATION_STYLES){
   await section.locator(`[role=tab][data-culture="${culture.id}"]`).click();
   for(const [event,label] of culture.events){
    await section.locator(`[role=radio][data-event="${event}"]`).click();
    assert.equal(await section.getAttribute('data-culture'),culture.id);
    assert.equal(await section.getAttribute('data-celebration'),event);
    await section.locator('img').evaluateAll(images=>Promise.all(images.map(async img=>{img.loading='eager';await img.decode();})));
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const file=`${width}-${culture.id}-${event}.png`;
    await section.screenshot({path:path.join(out,file),animations:'disabled',style:'.site-head{visibility:hidden!important}'});
    captures.push({width,culture:culture.label,event:label,file});
   }
  }
  await c.close();
 }
 assert.equal(captures.length,16);assert.deepEqual(errors,[]);assert.deepEqual(api,[]);
 await writeFile(path.join(out,'captures.json'),JSON.stringify({date:'2026-11-14',base,captures,errors,api,mode:'Actual local rendered section; BM, final static reduced-motion states, no customer writes. Not an animation recording or physical-device test.'},null,2));
 const cards=captures.map(c=>`<figure><a href="${c.file}"><img loading="lazy" src="${c.file}" alt="${c.culture} — ${c.event}, ${c.width}px"></a><figcaption>${c.culture} · ${c.event} · ${c.width}px <a download href="${c.file}">Download PNG</a></figcaption></figure>`).join('\n');
 await writeFile(path.join(out,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Warkah celebration section review</title><style>body{font:16px/1.6 system-ui;background:#fbf7f0;color:#34241e;margin:32px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px}figure{margin:0;background:white;padding:16px;border:1px solid #dccdbb;border-radius:12px}img{width:100%;height:360px;object-fit:contain;object-position:top}a{color:#782e27}figcaption{margin-top:12px}</style><h1>Warkah · Celebration section</h1><p>16 current screenshots: eight event combinations at 1440px desktop and 390px phone. BM interface. Final static states; animations are not recorded. Click an image for its full-resolution PNG.</p><main>${cards}</main></html>`);
 await writeFile(path.join(out,'README.md'),'# Current celebration-section screenshots\n\n16 PNGs: all eight event combinations at 1440px desktop and 390px phone, BM interface. Open index.html to browse, or upload individual PNGs to Claude Design. Chinese/Indian photography is intentionally unavailable. Captures show final static reduced-motion states; they do not demonstrate motion. Actual local UI/assets, isolated browser storage, no API writes. Review files stay outside public/build assets.\n');
 console.log(JSON.stringify({captures:captures.length,out,errors,api}));
}finally{await b.close();}
