// Built public pages only; no API fixture or customer writes.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import(process.env.WARKAH_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.MARKETING_BASE || 'http://127.0.0.1:5188', out = process.env.MARKETING_OUT || '/private/tmp/warkah-step12/production-browser';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.WARKAH_CHROME });
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  const page = await context.newPage(), errors = [], checks = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '/');
  await page.locator('.hv-panel').waitFor();
  await page.locator('.mk-open').click();
  await page.locator('.memory-viewer').waitFor();
  assert.match(await page.locator('.mv-counter').innerText(), /1 \/ 3/);
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('.mv-counter').innerText(), /2 \/ 3/);
  await page.keyboard.press('Escape');
  checks.push('Built homepage and shared manual sample viewer work with keyboard navigation');
  for (const path of ['/harga', '/privasi', '/terma']) {
    await page.goto(base + path);
    const content = page.locator(path === '/harga' ? '.pricing-page' : 'main');
    await content.waitFor();
    assert.ok((await content.innerText()).trim().length > 100);
  }
  checks.push('Built pricing and full privacy/terms routes render');
  for (const path of ['/papan', '/papan?foundation', '/papan?memory-cards']) {
    await page.goto(base + path);
    await page.locator('main').waitFor();
    assert.equal(await page.locator('.wk-foundation,.memory-review,.board').count(), 0);
    assert.match(await page.locator('main').innerText(), /tidak dijumpai|not found/i);
  }
  checks.push('Production review routes show not-found rather than internal controls');
  assert.deepEqual(errors, []);
  await writeFile(out + '/results.json', JSON.stringify({ base, builtAssets: true, mockedApi: false, checks, errors }, null, 2));
  console.log(JSON.stringify({ checks: checks.length, out }));
} finally { await browser.close(); }
