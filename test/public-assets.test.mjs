import{test}from'node:test';import assert from'node:assert/strict';
import{mkdtemp,mkdir,writeFile,readFile,rm}from'node:fs/promises';import{tmpdir}from'node:os';import path from'node:path';
import{copiedReference,pruneCopiedReferences}from'../scripts/public-asset-policy.mjs';
test('built copies exclude unreferenced crops and reference documents while retaining approved assets and font licences',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'warkah-asset-policy-')),allowed=new Set(['current.hash.480.webp']);
 try{for(const file of['marketing-media/current.hash.480.webp','marketing-media/old.hash.480.webp','marketing-media/README.md','demo-media/malay/suit-dress/hero.webp','fonts/README.md','fonts/face-OFL.txt','brand/seal-w.webp']){await mkdir(path.dirname(path.join(root,file)),{recursive:true});await writeFile(path.join(root,file),file);}
 const removed=await pruneCopiedReferences(root,allowed);assert.deepEqual(removed.sort(),['fonts/README.md','marketing-media/README.md','marketing-media/old.hash.480.webp']);
 for(const file of['marketing-media/current.hash.480.webp','demo-media/malay/suit-dress/hero.webp','fonts/face-OFL.txt','brand/seal-w.webp'])assert.equal(await readFile(path.join(root,file),'utf8'),file);
 assert.equal(copiedReference('assets/main.js',allowed),false);
 }finally{await rm(root,{recursive:true,force:true});}
});
