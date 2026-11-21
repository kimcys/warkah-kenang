import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
const manifest=JSON.parse(fs.readFileSync(new URL('../shared/marketing-samples.json',import.meta.url)));
test('only approved optimized sample files ship, with correct size, signature and content hash',()=>{
 const files=[];for(const entry of Object.values(manifest))for(const asset of Object.values(entry).filter(v=>v?.file)){
  files.push(asset.file);const data=fs.readFileSync(new URL('../public/marketing-samples/'+asset.file,import.meta.url));assert.equal(data.length,asset.bytes);assert(asset.file.includes(crypto.createHash('sha256').update(data).digest('hex').slice(0,12)));
  assert.equal(data.subarray(asset.mime==='audio/ogg'?0:asset.mime==='image/webp'?8:4,asset.mime==='audio/ogg'?4:asset.mime==='image/webp'?12:8).toString(),asset.mime==='audio/ogg'?'OggS':asset.mime==='image/webp'?'WEBP':'ftyp');
 }
 assert.deepEqual(fs.readdirSync(new URL('../public/marketing-samples',import.meta.url)).sort(),files.sort());
 assert(manifest.video.primary.bytes<2_000_000);assert(manifest.boomerang.primary.bytes<300_000);
});
