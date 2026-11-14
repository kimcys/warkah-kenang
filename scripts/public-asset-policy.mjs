import {readdir,rm} from 'node:fs/promises';
import path from 'node:path';

// Build-output cleanup only. Source/reference files in public/ stay unchanged.
export function copiedReference(name,marketingFiles){
 if(/(?:^|\/)README\.md$/i.test(name))return true;
 if(name.startsWith('marketing-media/'))return !marketingFiles.has(name.slice('marketing-media/'.length));
 return false;
}
export async function pruneCopiedReferences(outDir,marketingFiles){
 const removed=[];
 async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name),name=path.relative(outDir,file).split(path.sep).join('/');
  if(entry.isDirectory())await walk(file);
  else if(copiedReference(name,marketingFiles)){await rm(file);removed.push(name);}
 }}
 await walk(outDir);return removed;
}
export function publicAssetCleanup(manifest){
 const marketingFiles=new Set(Object.values(manifest).flatMap(slot=>slot.sizes.map(size=>size.file)));
 let outDir;
 return {name:'warkah-approved-public-assets',apply:'build',configResolved(config){outDir=path.resolve(config.root,config.build.outDir);if(outDir===path.resolve(config.root))throw Error('Build output must be separate from source');},async closeBundle(){await pruneCopiedReferences(outDir,marketingFiles);}};
}
