// Local read-only marketing capture; no customer/backend writes.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const { chromium } = await import(process.env.WARKAH_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.MARKETING_BASE || 'http://127.0.0.1:5180';
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const phase = process.argv[2] || 'before';
assert.ok(['before', 'after'].includes(phase));
const out = '/private/tmp/warkah-marketing-refresh-01';
await mkdir(out + '/' + phase, { recursive: true });
const stable = ['src/screens/home-v2.js','src/lib/marketing-experience.js','src/styles/marketing.css','src/style.css','src/lib/hero-open.js','src/lib/envelope.js','src/lib/postmark-send.js','src/lib/site-photos.json','shared/packages.ts','src/lib/pricing.js','api/src/lib/billing.ts','api/src/lib/manual.ts'];
const hashes = {};
for (const file of stable) hashes[file] = createHash('sha256').update(await readFile(file)).digest('hex');
const mapping = JSON.parse(await readFile('src/lib/site-photos.json', 'utf8'));
const packages = (await readFile('shared/packages.ts', 'utf8')).split('\n').filter(line => /^  (preview|foto|penuh):/.test(line));
const browser = await chromium.launch({ headless: true, executablePath: process.env.WARKAH_CHROME });
const cases = [];
try {
  for (const width of [390, 1440]) for (const reduced of [false, true]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await context.addInitScript(() => { localStorage.setItem('kenang-lang','ms'); localStorage.setItem('kenang-sound','off'); });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/');
    await page.locator('.hv-panel').waitFor();
    if (!reduced) { await page.locator('.hv-seal').focus(); await page.keyboard.press('Enter'); }
    await page.waitForFunction(() => document.querySelector('.hv-panel').dataset.hs === '5');
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.hv-hero').screenshot({ path: `${out}/${phase}/${width}-${reduced ? 'reduced' : 'normal'}-hero.png`, animations: 'disabled' });
    const headings = await page.locator('h2').allTextContents();
    await page.locator('#experiences').scrollIntoViewIfNeeded();
    await page.locator('#experiences').screenshot({ path: `${out}/${phase}/${width}-${reduced ? 'reduced' : 'normal'}-experiences.png`, animations: 'disabled' });
    await page.goto(base + '/harga');
    await page.locator('.plan-wrap').waitFor();
    await page.locator('.plan-wrap').screenshot({ path: `${out}/${phase}/${width}-${reduced ? 'reduced' : 'normal'}-pricing.png`, animations: 'disabled' });
    assert.deepEqual(errors, []);
    cases.push({ width, reduced, headings, errors });
    await context.close();
  }
} finally { await browser.close(); }
const result = { base, phase, hashes, packages, photoMapping: Object.fromEntries(Object.entries(mapping).map(([slot, value]) => [slot, value.source])), cases, backendWrites: false };
if (phase === 'after') {
  const before = JSON.parse(await readFile(out + '/before/results.json', 'utf8'));
  assert.deepEqual(hashes, before.hashes, 'Marketing composition, photo mapping, animation helpers and actual prices/offers must be unchanged in Step 1');
  assert.deepEqual(cases, before.cases);
}
await writeFile(`${out}/${phase}/results.json`, JSON.stringify(result, null, 2));
console.log(JSON.stringify({ phase, cases: cases.length, stableSources: stable.length, out }));
