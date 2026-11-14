import {chromium} from '/Users/hakimchica/.npm/_npx/705bc6b22212b352/node_modules/playwright-core/index.mjs';
import {installFixture} from './fixture.mjs';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const browser=await chromium.launch({headless:true,executablePath:'/Users/hakimchica/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const reports=[];
try {
 for(const lang of ['ms','en'])for(const textScale of [1,2]) {
  const context=await browser.newContext({viewport:{width:390,height:844},permissions:['camera','microphone'],reducedMotion:'reduce'});
  const fixture=await installFixture(context);
  await context.addInitScript(({lang,textScale})=>{localStorage.setItem('kenang-lang',lang);localStorage.setItem('kenang-sound','off');document.addEventListener('DOMContentLoaded',()=>{document.documentElement.style.fontSize=(16*textScale)+'px'})},{lang,textScale});
  const page=await context.newPage();page.setDefaultTimeout(10000);
  const check=async screen=>reports.push({lang,textScale,screen,...await page.evaluate(()=>({overflowPixels:Math.max(0,document.documentElement.scrollWidth-innerWidth),viewport:innerWidth,pageWidth:document.documentElement.scrollWidth}))});
  await page.goto('http://127.0.0.1:5180/review-event');await page.locator('.gl-body2').waitFor();await check('landing');
  await page.goto('http://127.0.0.1:5180/review-event/create');await page.locator('.ch-main').waitFor();await check('choose');
  await page.locator('.ch-main .btn.primary').click();await page.locator('.modetabs').waitFor();await check('photo-camera');
  await page.locator('.modetabs button').nth(1).click();await check('strip-camera');
  await page.goto('http://127.0.0.1:5180/review-event/wall');await page.locator('.pr.line').first().waitFor();await check('wall');
  await page.locator('.pr.line').first().click();await page.locator('dialog.memory-viewer').waitFor();await check('manual-viewer');
  await context.close();
 }
 writeFileSync(resolve(import.meta.dirname,'../../docs/guest-redesign-review/layout-findings.json'),JSON.stringify({method:'390px Chrome viewport; base root font-size 16px/32px; BM/EN; intercepted API fixtures. This tests root text scaling, not every browser zoom/text-size implementation.',reports},null,2));
 console.log(JSON.stringify({checks:reports.length,overflow:reports.filter(r=>r.overflowPixels>0)}));
} finally {await browser.close()}
