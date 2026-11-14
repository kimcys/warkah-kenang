// Run after a Vite production build. Verifies the shipped directory, not just source exclusions.
import assert from 'node:assert/strict';
import { readdir, readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {DEMO_PHOTOS} from '../src/lib/demo-samples.js';
const root=path.resolve('dist'),out=process.env.ACCEPTANCE_OUT || '/private/tmp/warkah-step12';
async function walk(dir){return (await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]))).flat()}
const files=await walk(root),failures=[];let bytes=0;
const manifest=JSON.parse(await readFile('src/lib/site-photos.json','utf8'));
const marketing=new Set(Object.values(manifest).flatMap(slot=>slot.sizes.map(size=>'marketing-media/'+size.file)));
const demo=new Set(['cake','cover','garden','steps'].map(name=>'demo-media/'+name+'.webp'));
for(const[pack,names]of Object.entries(DEMO_PHOTOS))for(const name of names)demo.add(`demo-media/malay/${pack}/${name}.webp`);
for(const file of files){const name=path.relative(root,file);bytes+=(await stat(file)).size;
 if(/(?:\.zip$|\.dc\.html$|\.map$|(?:^|\/)(?:docs|test|scripts|canvas-runtime|foundation|memory-card-review)(?:\/|[-.]))/i.test(name)||/^assets\/board-/.test(name))failures.push({file:name,reason:'review/test artifact'});
 if(/\.(?:js|html|css|json)$/.test(name)){const source=await readFile(file,'utf8');for(const marker of ['__reviewLegacy','__studioEvents','warkah-ui-step02','<x-dc','Simulate: confirmed','v2 · Untuk semakan'])if(source.includes(marker))failures.push({file:name,reason:`fixture/review marker: ${marker}`});}
 if(/(?:^|\/)README\.md$/i.test(name)||/\.(?:jpe?g|heic|heif|dng|raw|tiff?|psd)$/i.test(name))failures.push({file:name,reason:'reference document or source-photo format'});
 if(name.startsWith('marketing-media/')&&!marketing.has(name))failures.push({file:name,reason:'undeclared marketing derivative'});
 if(name.startsWith('demo-media/')&&!demo.has(name))failures.push({file:name,reason:'undeclared demo media'});
 if(marketing.has(name)||demo.has(name)){
  const data=await readFile(file);
  if(data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP')failures.push({file:name,reason:'not an actual WebP'});
  for(let offset=12;offset+8<=data.length;){const chunk=data.toString('ascii',offset,offset+4),size=data.readUInt32LE(offset+4);if(['EXIF','XMP '].includes(chunk))failures.push({file:name,reason:'source-photo metadata'});offset+=8+size+(size%2);}
 }
}
for(const expected of [...marketing,...demo])if(!files.includes(path.join(root,expected)))failures.push({file:expected,reason:'declared approved media missing'});
assert.ok(files.some(f=>f.endsWith('/demo-media/cover.webp')),'Legitimate labelled guest demo assets must remain');
await mkdir(out,{recursive:true});const result={build:'Vite production dist',files:files.map(f=>path.relative(root,f)),fileCount:files.length,totalBytes:bytes,failures,reviewArchivesPublished:false,approvedDemoAssetsRetained:true};await writeFile(path.join(out,'production-assets.json'),JSON.stringify(result,null,2));assert.deepEqual(failures,[]);console.log(JSON.stringify({files:files.length,totalBytes:bytes,reviewFixtureFailures:failures.length,out}));
