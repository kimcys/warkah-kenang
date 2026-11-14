import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SHOWCASE } from '../src/lib/cultural-showcase/states.js';
import { ART } from '../src/lib/cultural-showcase/assets.js';
import { normalizedShowcaseState } from '../src/lib/cultural-showcase/state.js';

test('session normalization preserves per-culture choices/photo without mutating customer or caller state', () => {
  const state={culture:'chinese',events:{malay:'reception',chinese:'banquet',indian:'ceremony'},photo:5,entered:true,other:'unchanged'};
  const before=structuredClone(state), result=normalizedShowcaseState(state,6);
  assert.deepEqual(result.events,state.events);assert.equal(result.culture,'chinese');assert.equal(result.photo,5);assert.equal(result.entered,true);
  result.events.malay='engagement';assert.deepEqual(state,before);
  assert.deepEqual(normalizedShowcaseState({culture:'unknown',events:{malay:'banquet'},photo:99},0),{culture:'malay',events:{...SHOWCASE.defaultEvent},photo:0,entered:false});
  assert.equal(normalizedShowcaseState({photo:-1},6).photo,5);
});

test('all eight canonical states have complete responsive artwork and honest demo destinations', () => {
  const ids=['malay.solemnisation','malay.reception','malay.engagement','chinese.tea','chinese.banquet','indian.engagement','indian.ceremony','indian.reception'];
  assert.deepEqual(Object.keys(SHOWCASE.states).sort(),ids.sort());
  assert.deepEqual(SHOWCASE.demo,{malay:'/demo?event=suit-dress&welcome',chinese:'/demo?event=chinese&welcome',indian:'/demo?event=indian&welcome'});
  for(const id of ids)for(const layout of Object.values(SHOWCASE.states[id].layouts)){
    assert.ok(layout.width>0&&layout.height>0);
    for(const layer of layout.layers)assert.ok(ART[layer.file],`${id}: missing ${layer.file}`);
    if(id.startsWith('malay.'))assert.ok(layout.photoSlots.length>0);
    else {assert.equal((layout.photoSlots || []).length,0);assert.ok(layout.pending);}
  }
});

test('shipped artwork is local standalone SVG, without embedded photos, scripts or remote references', async () => {
  assert.equal(Object.keys(ART).length,108);
  for(const file of Object.values(ART)){
    const svg=await readFile(new URL(file),'utf8');assert.match(svg,/<svg/);
    assert.doesNotMatch(svg,/<(?:script|foreignObject|image)\b|on(?:load|error)\s*=|(?:href|src)\s*=\s*["'](?:https?:|data:)/i);
  }
});
