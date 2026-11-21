import assert from 'node:assert/strict';import{mkdir,writeFile}from'node:fs/promises';
const{chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.WARKAH_PREVIEW_URL||'http://127.0.0.1:5191',out=process.env.WARKAH_CONTACT_EVIDENCE||'/private/tmp/warkah-floating-contact';await mkdir(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.WARKAH_CHROME,args:['--mute-audio']});const results=[];
try{
 for(const width of[320,390,1440])for(const lang of['ms','en']){
  const c=await b.newContext({viewport:{width,height:900},reducedMotion:lang==='ms'?'reduce':'no-preference'});await c.addInitScript(lang=>localStorage.setItem('kenang-lang',lang),lang);const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/help');
  const fab=p.locator('.wk-contact-launcher');await fab.waitFor();assert.equal(await p.locator('.wk-contact-launcher').count(),1);await fab.locator('img').evaluate(e=>e.decode());assert.equal(await fab.locator('img').getAttribute('src'),'/brand/seal-w.webp');
  const motion=await fab.locator('img').evaluate(e=>getComputedStyle(e).animationName);assert.equal(motion,lang==='ms'?'none':'wk-contact-seal-float');
  const r=await fab.boundingBox();assert(r.x>=0&&r.x+r.width<=width&&r.y+r.height<=900);assert.equal(await fab.getAttribute('aria-expanded'),'false');
  const footer=p.locator('footer');assert.equal(await footer.locator('.foot-brand .brand-lock img').count(),2);assert.equal(await footer.locator('.foot-brand-by').innerText(),'by MYKARYA ENTERPRISE');
  const email=footer.locator('a[href="mailto:hello@warkah.com.my"]'),wa=footer.locator('a[href="https://wa.me/601165335375"]');assert.equal(await wa.innerText(),'011-6533 5375');assert.equal(await wa.locator('svg').count(),1);assert.equal(await email.locator('svg').count(),1);
  await fab.click();const panel=p.locator('.wk-contact-dialog[open]');await panel.waitFor();assert.equal(await fab.getAttribute('aria-expanded'),'true');
  const chat=panel.locator('a[href="https://wa.me/601165335375"]'),mail=panel.locator('a[href="mailto:hello@warkah.com.my"]');assert.equal(await chat.count(),1);assert.equal(await mail.count(),1);assert.equal(await chat.getAttribute('target'),'_blank');assert((await chat.getAttribute('rel')).includes('noopener'));
  const close=panel.getByRole('button',{name:lang==='ms'?'Tutup':'Close',exact:true});assert(await panel.locator('.wk-dialog-title').evaluate(e=>e===document.activeElement));await p.keyboard.press('Tab');assert(await close.evaluate(e=>e===document.activeElement));
  await p.keyboard.press('Tab');assert(await chat.evaluate(e=>e===document.activeElement));await p.keyboard.press('Tab');assert(await mail.evaluate(e=>e===document.activeElement));await p.keyboard.press('Tab');assert(await close.evaluate(e=>e===document.activeElement));
  assert.equal(await panel.evaluate(e=>getComputedStyle(e).animationName),lang==='ms'?'none':'wk-contact-panel-rise');assert(await panel.locator('.wk-contact-value').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)<=14));
  await p.waitForTimeout(420);const bounds=await panel.boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=width+1);assert(bounds.width<=301,'Compact panel is at most 300px wide');await p.screenshot({path:`${out}/${width}-${lang}-open.png`});
  await p.keyboard.press('Escape');assert.equal(await p.locator('.wk-contact-dialog[open]').count(),0);assert(await fab.evaluate(e=>e===document.activeElement));assert.equal(await fab.getAttribute('aria-expanded'),'false');
  await fab.click();await p.mouse.click(5,5);assert.equal(await p.locator('.wk-contact-dialog[open]').count(),0);
  // Navigation while open (simulated router action) must dispose the old modal and restore normal focus/inert state.
  await fab.click();await p.evaluate(()=>document.querySelector('footer a[href="/terma"]').click());await p.getByRole('heading',{level:1,name:lang==='ms'?'Terma & Syarat':'Terms & Conditions',exact:true}).waitFor();assert.equal(await p.locator('.wk-contact-dialog').count(),0);assert.equal(await p.locator('.wk-contact-launcher').count(),1);
  // A language remount must clean up, never leave a second modal/launcher.
  await p.locator('.wk-contact-launcher').click();await p.evaluate(lang=>[...document.querySelectorAll('.site-lang button')].find(b=>b.textContent===(lang==='ms'?'EN':'BM')).click(),lang);await p.getByRole('heading',{level:1,name:lang==='ms'?'Terms & Conditions':'Terma & Syarat',exact:true}).waitFor();assert.equal(await p.locator('.wk-contact-dialog').count(),0);assert.equal(await p.locator('.wk-contact-launcher').count(),1);
  assert.deepEqual(errors,[]);results.push({width,lang,seal:true,contactIcons:true,keyboard:true,escape:true,outsideClick:true,routeCleanup:true,languageCleanup:true});await c.close();
 }
 const c=await b.newContext({viewport:{width:320,height:900}});const p=await c.newPage();await p.goto(base+'/help');await p.locator('.wk-contact-launcher').waitFor();
 await p.evaluate(()=>{localStorage.setItem('kenang-motion','reduce');document.documentElement.setAttribute('data-reduce-motion','');});assert.equal(await p.locator('.wk-contact-launcher img').evaluate(e=>getComputedStyle(e).animationName),'none');
 await p.evaluate(()=>document.documentElement.style.fontSize='200%');await p.locator('.wk-contact-launcher').click();const dialog=p.locator('.wk-contact-dialog[open]');assert(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1));await p.screenshot({path:out+'/320-large-open.png'});await p.keyboard.press('Escape');
 for(const route of['/','/harga']){await p.goto(base+route);await p.locator('.wk-contact-launcher').click();await p.locator('.wk-contact-dialog[open]').waitFor();await p.keyboard.press('Escape');assert.equal(await p.locator('.wk-contact-dialog[open]').count(),0);}
 await p.goto(base+'/demo/create?event=suit-dress');await p.getByRole('button',{name:/Nota suara|Voice note/}).waitFor();assert.equal(await p.locator('.wk-contact-launcher').count(),0);assert.equal(await p.locator('.wk-contact-dialog').count(),0);await c.close();
 await writeFile(out+'/results.json',JSON.stringify({profiles:results,largeText:true,homepage:true,pricing:true,guestUnaffected:true,messagesSent:false,physicalDevices:false},null,2));console.log('6 contact profiles passed; large text, homepage/pricing, route/remount cleanup and guest exclusion passed.');
}finally{await b.close();}
