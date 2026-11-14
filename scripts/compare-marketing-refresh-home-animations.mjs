import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const before=JSON.parse(await readFile(process.env.MARKETING_ANIMATION_BEFORE||'/private/tmp/warkah-foundation/marketing-refresh-01-before/results.json','utf8'));
const after=JSON.parse(await readFile(process.env.MARKETING_ANIMATION_AFTER||'/private/tmp/warkah-foundation/marketing-refresh-02-after/results.json','utf8'));
const differences=[],layoutAdjustments=[];let selectorCases=0;
function normalized(value){return value == null ? value : Object.fromEntries(Object.entries(value).map(([key,v])=>[key,key==='border'&&String(v).startsWith('0px none')?'0px none':v]));}
assert.equal(before.length,after.length);
for(let i=0;i<before.length;i++){
 const a=before[i],b=after[i];assert.equal(a.key,b.key);assert.deepEqual(b.errors,[]);
 for(const field of ['marketing','covered','uncovered','postcard'])for(const selector of Object.keys(a[field])){
  selectorCases++;const left=normalized(a[field][selector]),right=normalized(b[field][selector]);
  // Compare envelope geometry relative to its container. Record outer page-flow
  // origin/height separately; neither may conceal changes to seal/flap/card geometry.
  if(field==='marketing'){
   const oldPanel=a.marketing['.hv-panel'],newPanel=b.marketing['.hv-panel'];
   if(selector==='.hv-panel'){
    assert.ok(Math.abs(left.y-right.y)<=1,`${a.key}: unexpected outer hero origin shift`);
    if(left.height!==right.height)layoutAdjustments.push({key:a.key,selector,property:'height',before:left.height,after:right.height});
    if(left.y!==right.y)layoutAdjustments.push({key:a.key,selector,property:'y',before:left.y,after:right.y});
    delete left.y;delete right.y;
    delete left.height;delete right.height;
   }else{
    if(left.y!==right.y)layoutAdjustments.push({key:a.key,selector,property:'y',before:left.y,after:right.y});
    left.y=Math.round((left.y-oldPanel.y-oldPanel.height/2)*1000)/1000;
    right.y=Math.round((right.y-newPanel.y-newPanel.height/2)*1000)/1000;
    // CSS centring rounds to the browser's 1/64px layout unit.
    if(Math.abs(left.y-right.y)<=.02)right.y=left.y;
   }
  }
  if(JSON.stringify(left)!==JSON.stringify(right))differences.push({key:a.key,field,selector,left,right});
 }
 for(const field of ['marketingStates','coveredStates','uncoveredState','postStates','timings'])if(JSON.stringify(a[field])!==JSON.stringify(b[field]))differences.push({key:a.key,field});
}
const result={selectorCases,cases:before.length,layoutAdjustments,differences,centreRoundingTolerancePx:.02,fixtures:true,note:'Original animation sizes, transforms, centre-relative positions, states and helper timings. Outer hero container height/origin and corresponding child movement are recorded separately, not claimed identical. Not hardware or backend verification.'};
await writeFile(process.env.MARKETING_ANIMATION_OUT||'/private/tmp/warkah-marketing-refresh-02/animation-comparison.json',JSON.stringify(result,null,2));
assert.deepEqual(differences,[]);console.log(JSON.stringify({selectorCases,layoutAdjustments:layoutAdjustments.length,differences:differences.length}));
