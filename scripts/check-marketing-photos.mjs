// Real local assets, no API/image fixtures. Normal/reduced-motion marketing checks.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const { chromium } = await import(process.env.WARKAH_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.MARKETING_BASE || 'http://127.0.0.1:5180';
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const out = '/private/tmp/warkah-marketing-photos';
await mkdir(out, { recursive: true });
const manifest = JSON.parse(await readFile(new URL('../src/lib/site-photos.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ headless: true, executablePath: process.env.WARKAH_CHROME });
const results = [];
try {
  for (const width of [390, 1440]) for (const reduced of [false, true]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await context.addInitScript(() => { localStorage.setItem('kenang-lang', 'en'); localStorage.setItem('kenang-sound', 'off'); });
    const page = await context.newPage(), errors = [], legacy = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/site/')) legacy.push(request.url()); });
    await page.goto(base + '/');
    await page.locator('.hv-panel').waitFor();
    const hero = page.locator('.hv-photo-bg img');
    await hero.evaluate(img => img.decode());
    assert.match(await hero.getAttribute('src'), /^\/marketing-media\//);
    if (!reduced) {
      await page.locator('.hv-seal').focus();
      await page.keyboard.press('Enter');
    }
    await page.waitForFunction(() => document.querySelector('.hv-panel')?.dataset.hs === '5');
    await page.locator('.hv-hero').screenshot({ path: `${out}/${width}-${reduced ? 'reduced' : 'normal'}-hero.png`, animations: 'disabled' });
    await page.locator('.mk-phone').scrollIntoViewIfNeeded();
    const sample = page.locator('.mk-gallery-card img');
    await sample.evaluate(img => img.decode());
    const first = await sample.getAttribute('src');
    await page.locator('.mk-manual button').last().click();
    await sample.evaluate(img => img.decode());
    assert.notEqual(await sample.getAttribute('src'), first);
    await page.locator('.mk-open').click();
    await page.locator('.memory-viewer .wk-memory-viewport > img').evaluate(img => img.decode());
    await page.keyboard.press('ArrowRight');
    await page.locator('.memory-viewer .wk-memory-viewport > img').evaluate(img => img.decode());
    await page.keyboard.press('Escape');
    await page.locator('.mk-phone').screenshot({ path: `${out}/${width}-${reduced ? 'reduced' : 'normal'}-sample.png`, animations: 'disabled' });
    await page.evaluate(async () => {
      for (const img of document.images) if (img.src.includes('/marketing-media/')) { img.loading = 'eager'; await img.decode(); }
      const urls = new Set([...document.querySelectorAll('*')].flatMap(el => [...getComputedStyle(el).backgroundImage.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(m => m[1])).filter(url => url.includes('/marketing-media/')));
      for (const url of urls) await new Promise((resolve, reject) => { const img = new Image(); img.onload = resolve; img.onerror = reject; img.src = url; });
    });
    assert.deepEqual(legacy, []);
    assert.deepEqual(errors, []);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (width === 390 && reduced) for (const slot of Object.values(manifest)) for (const size of slot.sizes) {
      const response = await context.request.get(`${base}/marketing-media/${size.file}`);
      assert.equal(response.status(), 200);
      assert.match(response.headers()['content-type'], /image\/webp/);
      assert.equal((await response.body()).length, size.bytes);
    }
    results.push({ width, reduced, hero: await hero.getAttribute('src'), legacyRequests: legacy.length, errors, assetsMocked: false });
    await context.close();
  }
  await writeFile(out + '/results.json', JSON.stringify({ base, responsiveFiles: Object.values(manifest).reduce((sum, slot) => sum + slot.sizes.length, 0), results }, null, 2));
  console.log(JSON.stringify({ cases: results.length, out }));
} finally { await browser.close(); }
