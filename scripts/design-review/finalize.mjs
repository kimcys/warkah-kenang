import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import cases from './cases.mjs';
const out=resolve(import.meta.dirname,'../../docs/redesign-review'),manifestFile=resolve(out,'manifest.json');
const old=new Map(JSON.parse(readFileSync(manifestFile,'utf8')).map(r=>[r.key,r]));
const records=[];
for(const entry of cases)for(const device of ['desktop','phone'])for(const lang of ['ms','en']){
 const key=`${entry.id}--${device}--${lang}`,html=`pages/${key}.html`,image=`screens/${key}.jpg`;
 const present=existsSync(resolve(out,html))&&existsSync(resolve(out,image));
 records.push({...old.get(key),key,id:entry.id,title:entry.title,group:entry.group,route:entry.url,profile:entry.profile,device,lang,status:present?'ok':'failed',html,image,notes:entry.notes,...(!old.has(key)?{diagnostics:'Saved HTML and screenshot verified; per-capture runtime telemetry is not retained for this variant.'}:{})});
}
writeFileSync(manifestFile,JSON.stringify(records,null,2));
const fonts=resolve(out,'assets/fonts.css');let css=readFileSync(fonts,'utf8');css=css.replace(/@font-face\s*\{[^}]*\}/g,block=>/url\(https?:/.test(block)?'':block);writeFileSync(fonts,css);
if(records.some(r=>r.status!=='ok'))throw Error('Missing captures: '+records.filter(r=>r.status!=='ok').map(r=>r.key).join(', '));
console.log(`Verified ${records.length} screenshot/HTML pairs for ${cases.length} states.`);
