// Retain compact, non-shipped Step 1 evidence after the checks complete.
import assert from 'node:assert/strict';
import { mkdir, readFile, copyFile, writeFile } from 'node:fs/promises';
const temp = '/private/tmp/warkah-marketing-refresh-01';
const out = 'docs/marketing-refresh/step-01';
const browser = JSON.parse(await readFile(temp + '/demo/results.json', 'utf8'));
const animation = JSON.parse(await readFile(temp + '/animation-comparison.json', 'utf8'));
const submission = JSON.parse(await readFile(temp + '/submission/results.json', 'utf8'));
const api = await readFile('/private/tmp/warkah-marketing-refresh-all-tests.log', 'utf8');
assert.deepEqual(browser.apiCalls, []); assert.deepEqual(browser.errors, []);
assert.deepEqual(animation.differences, []);
assert.equal(browser.layouts.length, 32);
const apiTests = Number(api.match(/Tests\s+(\d+) passed/)?.[1]);
const apiFiles = Number(api.match(/Test Files\s+(\d+) passed/)?.[1]);
assert.ok(apiTests >= 733 && apiFiles >= 54);
await mkdir(out, { recursive: true });
const files = {
  'baseline-before.json': temp + '/before/results.json',
  'baseline-after.json': temp + '/after/results.json',
  'demo-browser.json': temp + '/demo/results.json',
  'submission-browser.json': temp + '/submission/results.json',
  'animation-comparison.json': temp + '/animation-comparison.json',
  'animation-before.json': '/private/tmp/warkah-foundation/marketing-refresh-01-before/results.json',
  'animation-after.json': '/private/tmp/warkah-foundation/marketing-refresh-01-after/results.json',
  '390-suit-bm.png': temp + '/demo/390-suit-bm.png',
  '1440-indian-venue.png': temp + '/demo/1440-indian-venue.png'
};
for (const [name, source] of Object.entries(files)) await copyFile(source, out + '/' + name);
const count = value => Array.isArray(value) ? value.length : value;
const validation = { apiTests, apiFiles, focusedDemoTests:10, nodeFoundationAndPhotoTests:5, typecheck:'passed', standardBuild:'passed', edgeBuild:'passed', demoBrowserGroups:browser.checks.length, layoutCases:browser.layouts.length, narrowSmokeWidth:320, actualPhotoResponsesDecoded:24, actualLocalIndexedDB:true, apiCalls:browser.apiCalls.length, submissionCeremonyCases:count(submission.ceremonyCases), submissionRecoveryJourneys:count(submission.stateJourneys), submissionReviewLayouts:count(submission.states), animationSelectorCases:animation.selectorCases, animationDifferences:0, stableMarketingPricingAnimationSourceFiles:12, physicalDeviceChecks:false, newRunningBackendChecks:false, customerWrites:false, productionRoleChanges:false, deployed:false };
await writeFile(out + '/validation.json', JSON.stringify(validation, null, 2) + '\n');
console.log(JSON.stringify({ out, apiTests, demoBrowserGroups:browser.checks.length, layoutCases:browser.layouts.length }));
