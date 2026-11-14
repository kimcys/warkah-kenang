// Compact local evidence only; never copied into public/ or deployed.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
const temp='/private/tmp/warkah-marketing-refresh-02',out='docs/marketing-refresh/step-02';
const json=async path=>JSON.parse(await readFile(path,'utf8'));
const home=await json(temp+'/results.json'),animation=await json(temp+'/animation-comparison.json'),photos=await json('/private/tmp/warkah-marketing-photos/results.json');
const connected=await json(temp+'/connected/results.json'),states=await json(temp+'/states/results.json'),submission=await json(temp+'/submission/results.json');
const production=await json(temp+'/production-browser/results.json'),assets=await json(temp+'/production-assets.json');
assert.deepEqual(home.errors,[]);assert.deepEqual(home.apiCalls,[]);assert.deepEqual(animation.differences,[]);assert.deepEqual(assets.failures,[]);
assert.equal(home.layouts.length,16);assert.equal(photos.results.length,4);assert.equal(photos.responsiveFiles,34);
const api=await readFile('/private/tmp/warkah-step2-api.log','utf8'),apiTests=Number(api.match(/Tests\s+(\d+) passed/)?.[1]),apiFiles=Number(api.match(/Test Files\s+(\d+) passed/)?.[1]);
assert.equal(apiTests,737);assert.equal(apiFiles,55);
const count=value=>Array.isArray(value)?value.length:value;
const validation={apiTests,apiFiles,typecheck:'passed',edgeBuild:'passed',standardBuild:'passed',scopedCssTests:4,photoManifestTests:1,homeGroups:home.checks.length,homeLayouts:home.layouts.length,narrowWidth:320,realImageCases:photos.results.length,responsiveImageFiles:photos.responsiveFiles,connectedGroups:connected.checks.length,connectedLayouts:connected.layoutStates,stateGroups:states.checks.length,ceremonyCases:count(submission.ceremonyCases),recoveryJourneys:count(submission.stateJourneys),reviewLayouts:count(submission.states),animationSelectorCases:animation.selectorCases,expectedHeroLayoutAdjustments:animation.layoutAdjustments.length,unexpectedAnimationDifferences:animation.differences.length,productionBrowserGroups:production.checks.length,productionFiles:assets.fileCount,forbiddenArtifacts:assets.failures.length,realBackendIntegration:false,physicalDevices:false,customerWrites:false,deployed:false};
await mkdir(out,{recursive:true});
for(const[name,path]of Object.entries({
 'baseline-before.json':temp+'/before/results.json','homepage-browser.json':temp+'/results.json',
 'connected-browser.json':temp+'/connected/results.json','states-browser.json':temp+'/states/results.json',
 'submission-browser.json':temp+'/submission/results.json','photo-browser.json':'/private/tmp/warkah-marketing-photos/results.json',
 'animation-comparison.json':temp+'/animation-comparison.json','animation-before.json':'/private/tmp/warkah-foundation/marketing-refresh-01-before/results.json','animation-after.json':'/private/tmp/warkah-foundation/marketing-refresh-02-after/results.json',
 'production-browser.json':temp+'/production-browser/results.json','production-assets.json':temp+'/production-assets.json',
 '390-en-venue.png':temp+'/after/390-en-normal-reduced-showcase.png','1440-bm-showcase.png':temp+'/after/1440-ms-normal-reduced-showcase.png',
 '390-bm-home.png':temp+'/after/390-ms-normal-reduced-page.png','1440-en-home.png':temp+'/after/1440-en-normal-reduced-page.png'
}))await copyFile(path,`${out}/${name}`);
await writeFile(out+'/validation.json',JSON.stringify(validation,null,2)+'\n');console.log(JSON.stringify(validation));
