// Replays existing regression scripts without changing their transport assumptions.
// Run fixtures and backend separately; backend scripts guard the isolated temporary Worker.
import { spawn } from 'node:child_process';
import { mkdir, writeFile, open } from 'node:fs/promises';
const mode=process.argv[2] || 'fixtures';
if(!['fixtures','backend'].includes(mode))throw Error('Use fixtures or backend');
const out=process.env.ACCEPTANCE_OUT||'/private/tmp/warkah-step12',logDir=out+'/logs';await mkdir(logDir,{recursive:true});
const fixtures=['check-foundation','check-owner','check-dashboard','check-dashboard-extra','check-memory-card','check-memory-card-flows','check-capture','check-capture-errors','check-capture-gallery','check-strip-editor','check-strip-rendering','check-submission','check-submission-extra','check-guest-journey','check-guest-interactions','check-guest-states','check-venue-tools','check-venue-extra','check-venue-artifacts','check-marketing','check-marketing-states','check-staff-studio','check-staff-races','check-route-lifecycle'];
const backend=['check-owner-backend','check-dashboard-backend','check-memory-card-backend','check-submission-backend','check-guest-backend'];
const results=[];
for(const name of mode==='backend'?backend:fixtures){
 const log=await open(logDir+'/'+name+'.log','w'),start=Date.now();
 const env={...process.env,FOUNDATION_OUT:out+'/foundation',OWNER_OUT:out+'/owner',MARKETING_OUT:out+'/marketing',STAFF_OUT:out+'/staff',SUBMISSION_OUT:out+'/submission',OWNER_TEST_BASE:'http://127.0.0.1:5187',OWNER_TEST_OTP_LOG:'/private/tmp/warkah-step02-backend/worker.log',OWNER_TEST_OUT:out+'/backend-owner'};
 const exitCode=await new Promise((resolve,reject)=>{const child=spawn(process.execPath,['scripts/'+name+'.mjs'],{env,stdio:['ignore',log.fd,log.fd]});child.once('error',reject);child.once('exit',resolve)});await log.close();
 const row={script:name,exitCode,elapsedMs:Date.now()-start,log:logDir+'/'+name+'.log'};results.push(row);await writeFile(out+'/'+mode+'-runs.json',JSON.stringify({mode,transport:mode==='backend'?'running isolated Worker/D1/R2 through Vite proxy':'isolated browser fixtures/synthetic devices as identified by each script',results},null,2));console.log(JSON.stringify(row));
}
if(results.some(r=>r.exitCode!==0))process.exitCode=1;
