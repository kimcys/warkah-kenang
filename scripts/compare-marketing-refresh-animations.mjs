import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
const root = '/private/tmp/warkah-foundation/marketing-refresh-01-';
const before = JSON.parse(await readFile(root + 'before/results.json', 'utf8'));
const after = JSON.parse(await readFile(root + 'after/results.json', 'utf8'));
const normalize = value => {
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, key === 'border' && typeof entry === 'string' && entry.startsWith('0px none') ? '0px none' : normalize(entry)]));
  return value;
};
const differences = []; let selectorCases = 0;
assert.equal(before.length, after.length);
for (let i = 0; i < before.length; i++) {
  assert.equal(before[i].key, after[i].key);
  for (const field of ['marketing', 'covered', 'uncovered', 'postcard']) for (const [selector, value] of Object.entries(before[i][field])) {
    selectorCases++;
    if (JSON.stringify(normalize(value)) !== JSON.stringify(normalize(after[i][field][selector]))) differences.push({ key: before[i].key, field, selector });
  }
  for (const field of ['marketingStates','coveredStates','uncoveredState','postStates','timings']) if (JSON.stringify(before[i][field]) !== JSON.stringify(after[i][field])) differences.push({ key: before[i].key, field });
  assert.deepEqual(after[i].errors, []);
}
const result = { selectorCases, cases: before.length, differences, fixtures: true, note: 'Geometry/state/timing checks directly exercise original helpers; this is not a real upload or hardware test.' };
await writeFile('/private/tmp/warkah-marketing-refresh-01/animation-comparison.json', JSON.stringify(result, null, 2));
assert.deepEqual(differences, []);
console.log(JSON.stringify(result));
