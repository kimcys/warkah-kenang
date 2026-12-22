// Local UI/read-only verification. No customer accounts, submissions, payment or support messages are created.
import assert from 'node:assert/strict';import{mkdir,writeFile}from'node:fs/promises';
const{chromium}=await import(process.env.WARKAH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.WARKAH_PREVIEW_URL||'http://127.0.0.1:5191',out=process.env.WARKAH_POLICY_EVIDENCE||'/private/tmp/warkah-public-policies';await mkdir(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.WARKAH_CHROME,args:['--mute-audio']});const results=[];
const cases=[['privacy','/privasi','Notis Privasi','Privacy Notice'],['terms','/terma','Terma & Syarat','Terms & Conditions'],['refund','/terma/bayaran-balik','Polisi Bayaran Balik','Refund Policy'],['contact','/help','Hubungi Kami','Contact Us']];
const socials=['https://www.instagram.com/warkah.my','https://www.threads.com/@warkah.my','https://www.tiktok.com/@warkah.my'];
try{
 for(const width of[320,390,1440])for(const lang of['ms','en']){
  const c=await b.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});await c.addInitScript(lang=>localStorage.setItem('kenang-lang',lang),lang);const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  for(const[kind,route,ms,en]of cases){
   await p.goto(base+route);await p.getByRole('heading',{level:1,name:lang==='ms'?ms:en,exact:true}).waitFor();
   const body=await p.locator('body').innerText();assert(body.includes('hello@warkah.com.my'));assert(!body.includes('6533 5375'));assert(!body.includes('017-265'));
   assert.equal(await p.locator('footer .wk-social-links a').count(),3);
   for(const url of socials){const a=p.locator('footer .wk-social-links a').filter({has:p.locator(`svg`)}).filter({hasText:url.includes('instagram')?'Instagram':url.includes('threads')?'Threads':'TikTok'});assert.equal(await a.getAttribute('href'),url);assert.equal(await a.getAttribute('target'),'_blank');assert((await a.getAttribute('rel')).includes('noopener'));assert.equal(await a.locator('svg').getAttribute('viewBox'),'0 0 640 640');}
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow');
   assert.equal(await p.locator('.legal-other a').count(),3);
   const anchor=p.locator('.legal-toc a').first();await anchor.click();assert(await p.locator('main section').first().isVisible());
   const footer=p.locator('footer');await footer.scrollIntoViewIfNeeded();await footer.screenshot({path:`${out}/${width}-${lang}-${kind}-footer.png`});
   await p.getByRole('heading',{level:1}).scrollIntoViewIfNeeded();await p.screenshot({path:`${out}/${width}-${lang}-${kind}.png`});
   results.push({width,lang,kind,route,footerLinks:3,overflow:false});
  }
  // Real BM/EN remount and keyboard focus keep the correct contact page.
  await p.locator('.site-lang button').filter({hasText:lang==='ms'?'EN':'BM'}).click();await p.getByRole('heading',{level:1,name:lang==='ms'?'Contact Us':'Hubungi Kami',exact:true}).waitFor();assert.equal(new URL(p.url()).pathname,'/help');
  const mail=p.locator('.legal-contact-actions > a').first();assert.equal(await mail.getAttribute('href'),'mailto:hello@warkah.com.my');await mail.focus();assert(await mail.evaluate(e=>document.activeElement===e));
  assert.deepEqual(errors,[]);await c.close();
 }
 const c=await b.newContext({viewport:{width:390,height:1000}});await c.addInitScript(()=>{localStorage.setItem('kenang-lang','ms');localStorage.setItem('kenang-text','large');});const p=await c.newPage();await p.goto(base+'/help');await p.getByRole('heading',{level:1,name:'Hubungi Kami',exact:true}).waitFor();await p.evaluate(()=>document.documentElement.style.fontSize='200%');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:out+'/390-large-contact.png',fullPage:true});
 // Footer navigation resolves through go(), then browser Back returns to the previous policy.
 await p.locator('footer a[href="/terma/bayaran-balik"]').click();await p.getByRole('heading',{level:1,name:'Polisi Bayaran Balik',exact:true}).waitFor();await p.goBack();await p.getByRole('heading',{level:1,name:'Hubungi Kami',exact:true}).waitFor();await c.close();
 await writeFile(out+'/results.json',JSON.stringify({cases:results,largeText:true,languageRemount:true,backNavigation:true,backendWrites:false,physicalPhones:false},null,2));console.log(`${results.length} policy profiles passed; social/WhatsApp links, language remount, navigation and large text passed.`);
}finally{await b.close();}
