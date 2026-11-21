// One local-only CHIP test workspace. Never deploys, uploads secrets or touches remote D1/R2.
import {spawn} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),api=path.join(root,'api');
const vars=path.join(api,'.dev.vars');
if(!existsSync(vars)){console.error('Create api/.dev.vars with CHIP test credentials. See docs/CHIP.md.');process.exit(1);}
const env=parseEnv(readFileSync(vars,'utf8'));
if(!env.CHIP_API_KEY||!env.CHIP_BRAND_ID){console.error('Missing CHIP_API_KEY / CHIP_BRAND_ID in api/.dev.vars. Values are never printed.');process.exit(1);}
if(env.PAYMENT_MODE!=='chip-test'||env.CHIP_ALLOW_TEST!=='true'||!['http://localhost:5193','http://127.0.0.1:5193'].includes(env.PUBLIC_ORIGIN)){
 console.error('Local test settings required: PAYMENT_MODE=chip-test, CHIP_ALLOW_TEST=true, PUBLIC_ORIGIN=http://localhost:5193');process.exit(1);
}
console.log('CHIP test credentials present. Local app: '+env.PUBLIC_ORIGIN+' | isolated API: http://127.0.0.1:8793');
if(env.RESEND_API_KEY && env.EMAIL_FROM){
 console.log('Email: Resend configured. Login codes will be sent to the requested inbox; CHIP payments remain test-only.');
}else if(env.EMAIL_MODE==='fake'){
 console.warn('Email: CONSOLE ONLY — no inbox delivery. For Resend, set RESEND_API_KEY and EMAIL_FROM in api/.dev.vars, remove EMAIL_MODE=fake, then restart.');
}else{
 console.warn('Email: not configured. Set RESEND_API_KEY and EMAIL_FROM in api/.dev.vars before signing in.');
}
if(process.argv.includes('--check'))process.exit(0);
const wrangler=path.join(api,'node_modules/.bin/wrangler'),vite=path.join(root,'node_modules/.bin/vite');
const migrate=spawn(wrangler,['d1','migrations','apply','warkah-kenang','--local','--persist-to','.wrangler/chip-local'],{cwd:api,stdio:'inherit',env:process.env});
const code=await new Promise(resolve=>{migrate.once('error',()=>resolve(1));migrate.once('exit',resolve);});if(code!==0)process.exit(Number(code)||1);
const children=[];let stopping=false;
const stop=()=>{if(stopping)return;stopping=true;for(const child of children)child.kill('SIGTERM');};
for(const signal of['SIGINT','SIGTERM'])process.once(signal,stop);
function launch(file,args,cwd,extra={}){const child=spawn(file,args,{cwd,stdio:'inherit',env:{...process.env,...extra}});children.push(child);child.once('error',error=>{console.error(error.message);process.exitCode=1;stop();});child.once('exit',code=>{if(!stopping){process.exitCode=code||0;stop();}});}
launch(wrangler,['dev','--ip','127.0.0.1','--port','8793','--persist-to','.wrangler/chip-local'],api);
launch(vite,['--host','127.0.0.1','--port','5193','--strictPort'],root,{VITE_API:'1',VITE_API_PROXY:'http://127.0.0.1:8793',VITE_SITE_PHOTOS_PROXY:'https://kenang.warkah.com.my'});
