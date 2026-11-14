// Public UI uses real assets; auth/owner endpoints are isolated fixtures, not payments.
import assert from 'node:assert/strict';
import{mkdir,writeFile}from'node:fs/promises';
import{installFixture}from'./design-review/fixture.mjs';
const{chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.MARKETING_BASE||'http://127.0.0.1:5180',out=process.env.SALES_OUT||'/private/tmp/warkah-marketing-refresh-03/sales';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.WARKAH_CHROME});const contexts=[],errors=[],checks=[],layouts=[];
async function setup(profile='free',width=390,lang='en',large=false){const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});contexts.push(c);await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());await c.addInitScript(({lang,large})=>{localStorage.setItem('kenang-lang',lang);localStorage.setItem('kenang-text',large?'large':'normal');localStorage.setItem('kenang-sound','off');},{lang,large});const fixture=await installFixture(c,profile);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return{p,c,fixture};}
try{
 for(const width of[390,1440])for(const lang of['ms','en'])for(const large of[false,true]){
  const{p,c}=await setup('free',width,lang,large);
  for(const path of['/','/harga']){
   await p.goto(base+path);await p.locator('.wk-plan-two').waitFor();await p.evaluate(()=>document.fonts.ready);if(large)await p.addStyleTag({content:'html{font-size:200%!important}'});
   assert.deepEqual(await p.locator('.wk-plan-two .plan-card').evaluateAll(els=>els.map(e=>e.dataset.plan)),['preview','foto']);
   assert.equal(await p.locator('.event-count,.plan-pick').count(),0);
   assert.equal(await p.locator('.wk-plan-two [data-plan=foto] s').innerText(),'RM99');
   assert.equal(await p.locator('.wk-plan-two [data-plan=foto] .plan-price strong').innerText(),'RM79');
   assert.equal(await p.locator('.wk-plan-two [data-plan=preview] .plan-price strong').innerText(),'RM0');
   assert.doesNotMatch(await p.locator('body').textContent(),/RM149|RM70|Warkah Satu Majlis|Warkah Dua Majlis|two paid packages|dua pakej berbayar/i);
   if(path==='/harga'){await p.locator('.pricing-details summary').click();assert.equal(await p.locator('.pricing-comparison-row').first().locator('[data-plan=penuh]').count(),0);}
   if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))console.log(await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(-15).map(e=>({class:e.className,width:e.getBoundingClientRect().width,text:e.textContent.slice(0,75)}))));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}/${lang}/${large}/${path} overflow`);
   if(!large){await p.locator('.wk-plan-two').screenshot({path:`${out}/${width}-${lang}-${path==='/'?'home':'pricing'}-plans.png`,style:'.site-head{visibility:hidden!important}'});}
   layouts.push({width,lang,large,path});
  }await c.close();
 }
 checks.push('16 public pricing/home layouts: RM0/79 payable, RM99 struck reference, no retired sales/selector/copy, comparison and 200% text');
 const a=await setup('signin');await a.p.goto(base+'/');await a.p.locator('.hv-priceline').click();await a.p.locator('.plan-wrap').waitFor();assert.equal(new URL(a.p.url()).pathname,'/harga');
 await a.p.locator('.plan-card[data-plan=preview] a').click();await a.p.locator('#sign-email').waitFor();
 await a.p.locator('#sign-email').fill('isolated-fixture@example.test');await a.p.getByRole('button',{name:'Send code',exact:true}).click();await a.p.locator('#sign-code').waitFor();
 await a.p.locator('#sign-code').fill('123456');await a.p.waitForFunction(()=>document.querySelector('.wk-signin-form [aria-invalid=true]')||document.querySelector('.wk-status[role=alert]')?.textContent);
 assert.equal(a.fixture.mutations.filter(m=>m.path==='/api/auth/otp/request').length,1);assert.equal(a.fixture.mutations.filter(m=>m.path==='/api/auth/otp/verify').length,1);
 assert.equal(await a.p.locator('.wk-signin').count(),1);await a.c.close();
 checks.push('Homepage → pricing → real sign-in form request and invalid-code UI, using mocked OTP transport and no authentication bypass');
 const u=await setup('free');await u.p.goto(base+'/app/upgrade/review-wedding?event=review-event');await u.p.locator('.up-sum').waitFor();
 assert.equal(await u.p.locator('.up-pay b').innerText(),'RM79');assert.equal(await u.p.locator('.plan-was').innerText(),'RM99');
 const message=await u.p.locator('.wk-upgrade-message').inputValue(),href=await u.p.locator('a.up-cta').getAttribute('href');assert.equal(new URL(href).searchParams.get('text'),message);assert.match(message,/Warkah Premium \(RM79\)/);assert.doesNotMatch(message,/RM99|RM149/);
 assert.equal(await u.p.locator('button.up-cta').count(),0);assert.equal(await u.p.locator('.plan-pick').count(),0);await u.c.close();
 checks.push('Manual free→Premium offer shows reference separately; exact WhatsApp text/href pays RM79 and retains selected event');
 for(const profile of['upgrade-paid','upgrade-top']){const x=await setup(profile);await x.p.goto(base+'/app/upgrade/review-wedding');await x.p.getByText(profile==='upgrade-paid'?'You already have Premium. No upgrade is needed.':'Your existing Dua Majlis package is retained. Both events and your access stay unchanged.',{exact:true}).waitFor();assert.equal(await x.p.locator('.up-cta').count(),0);await x.c.close();}
 checks.push('Existing Premium and legacy two-event accounts receive no repurchase/lower-package CTA');
 assert.deepEqual(errors,[]);await writeFile(out+'/results.json',JSON.stringify({checks,layouts,errors,fixtures:true,livePayment:false,liveBackend:false,customerWrites:false},null,2));console.log(JSON.stringify({checks:checks.length,layouts:layouts.length,out}));
}finally{for(const c of contexts)await c.close();await browser.close();}
