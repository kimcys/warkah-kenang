// Retain local review evidence; never publish it as app assets.
import assert from 'node:assert/strict';
import{readFile,writeFile,mkdir,copyFile}from'node:fs/promises';
import{createHash}from'node:crypto';
const temp='/private/tmp/warkah-marketing-refresh-03',out='docs/marketing-refresh/step-03';
const json=async p=>JSON.parse(await readFile(p,'utf8'));
const sales=await json(temp+'/sales/results.json'),connected=await json(temp+'/connected/results.json'),staff=await json(temp+'/staff/results.json'),animation=await json(temp+'/animation-comparison.json'),submission=await json(temp+'/submission/results.json'),production=await json(temp+'/production-browser/results.json'),assets=await json(temp+'/production-assets.json');
assert.equal(sales.layouts.length,16);assert.equal(connected.layoutStates,48);assert.equal(staff.layoutStates,32);assert.deepEqual(animation.differences,[]);assert.deepEqual(assets.failures,[]);
const api=await readFile('/private/tmp/warkah-step3-api.log','utf8');const apiTests=Number(api.match(/Tests\s+(\d+) passed/)?.[1]),apiFiles=Number(api.match(/Test Files\s+(\d+) passed/)?.[1]);assert.equal(apiTests,744);assert.equal(apiFiles,56);assert.doesNotMatch(api,/Test Files.*failed/);
const baseline=await json('/private/tmp/warkah-marketing-refresh-02/before/results.json');
const preserved=['src/style.css','src/lib/hero-open.js','src/lib/envelope.js','src/lib/postmark-send.js','src/lib/site-photos.json'];
for(const file of preserved)assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'),baseline.hashes[file]);
const count=v=>Array.isArray(v)?v.length:v;
const validation={apiTests,apiFiles,focusedSalesTests:7,typecheck:'passed',standardBuild:'passed',edgeBuild:'passed',scopedCssTests:4,photoManifestTests:1,salesBrowserGroups:sales.checks.length,salesLayouts:sales.layouts.length,connectedGroups:connected.checks.length,connectedLayouts:connected.layoutStates,staffStudioGroups:staff.checks.length,staffStudioLayouts:staff.layoutStates,animationMeasurements:animation.selectorCases,unexpectedAnimationDifferences:0,ceremonyCases:count(submission.ceremonyCases),recoveryJourneys:count(submission.stateJourneys),reviewLayouts:count(submission.states),productionBrowserGroups:production.checks.length,productionFiles:assets.fileCount,forbiddenArtifacts:0,preserved,standaloneBackendBrowser:false,liveFirebase:false,realPayments:false,customerWrites:false,productionRolesChanged:false,deployed:false};
await mkdir(out,{recursive:true});
for(const[name,path]of Object.entries({'sales-browser.json':temp+'/sales/results.json','connected-browser.json':temp+'/connected/results.json','staff-studio-browser.json':temp+'/staff/results.json','animation-comparison.json':temp+'/animation-comparison.json','submission-browser.json':temp+'/submission/results.json','production-browser.json':temp+'/production-browser/results.json','production-assets.json':temp+'/production-assets.json','390-en-pricing.png':temp+'/sales/390-en-pricing-plans.png','1440-bm-home-pricing.png':temp+'/sales/1440-ms-home-plans.png','390-en-staff.jpg':temp+'/staff/390-activation.jpg','390-en-studio.jpg':temp+'/staff/390-editor.jpg'}))await copyFile(path,`${out}/${name}`);
await writeFile(out+'/validation.json',JSON.stringify(validation,null,2)+'\n');console.log(JSON.stringify(validation));
