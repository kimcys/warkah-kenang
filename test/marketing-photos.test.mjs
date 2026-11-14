import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

test('every responsive marketing photo ships locally with its declared content hash and source', async () => {
  const root = new URL('../', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('src/lib/site-photos.json', root), 'utf8'));
  const packs = new Set();
  for (const slot of Object.values(manifest)) {
    assert.match(slot.source, /^\/demo-media\/malay\/(baju-melayu-dress|suit-dress)\/[a-z0-9-]+\.webp$/);
    packs.add(slot.source.split('/')[3]);
    await readFile(new URL('public' + slot.source, root));
    assert.ok(slot.sizes.length >= 2);
    for (const size of slot.sizes) {
      const bytes = await readFile(new URL('public/marketing-media/' + size.file, root));
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
      assert.equal(size.bytes, bytes.length);
      assert.ok(bytes.length < 1024 * 1024, 'Keep high-resolution images bounded without forcing thumbnail compression');
      assert.ok(size.w <= slot.sourceWidth && size.h <= slot.sourceHeight, 'Never upscale the supplied photo');
      assert.ok(size.file.includes(createHash('sha256').update(bytes).digest('hex').slice(0, 10)));
      assert.equal(bytes.indexOf(Buffer.from('EXIF')), -1, 'no original metadata');
    }
    const highest = slot.sizes.at(-1),ratio=slot.sizes[0].w/slot.sizes[0].h;
    assert.equal(slot.quality,92);
    assert.equal(slot.fromPhotographerOriginal,slot.source.includes('/suit-dress/'),'Keep the matched photographer originals for the suit collection');
    assert.equal(highest.w,Math.min(slot.sourceWidth,Math.floor(slot.sourceHeight*ratio),1920),'Include the largest useful native-resolution candidate');
  }
  assert.deepEqual([...packs].sort(), ['baju-melayu-dress', 'suit-dress']);
  const originalBajuSlots = new Set(['letter', 'print', 'strip1', 'strip3', 'bw-steps', 'cake', 'hands-stage', 'pelamin-wide']);
  for (const [name, slot] of Object.entries(manifest)) {
    assert.ok(slot.source.includes(originalBajuSlots.has(name) ? '/suit-dress/' : '/baju-melayu-dress/'), `${name} must use the opposite pack from its original placement`);
  }
  const photoOrder = {'hands-stage':'suit-dress/hero','park-sitting':'baju-melayu-dress/hero','bw-steps':'suit-dress/couple-3','sofa-kiss':'baju-melayu-dress/couple-3','cake':'suit-dress/couple-1','standing':'baju-melayu-dress/couple-1'};
  for(const[slot,source]of Object.entries(photoOrder))assert.equal(manifest[slot].source,`/demo-media/malay/${source}.webp`,'Quality improvements must preserve the actual supplied photo');
});
