import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// The cover photos of the home page's "Satu warkah untuk setiap majlis" phone (scripts/occasion-photos.py).
test('every non-wedding kind except "other" has a local, metadata-free cover photo with its declared hash', async () => {
  const root = new URL('../', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('src/lib/occasion-photos.json', root), 'utf8'));
  assert.deepEqual(Object.keys(manifest).sort(), ['birthday', 'corporate', 'open_house', 'thanksgiving']);
  for (const [kind, photo] of Object.entries(manifest)) {
    assert.ok(photo.sizes.length >= 2, kind);
    for (const size of photo.sizes) {
      const bytes = await readFile(new URL('public/marketing-media/' + size.file, root));
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
      assert.equal(size.bytes, bytes.length);
      assert.ok(bytes.length < 400 * 1024, 'a phone cover stays small');
      assert.ok(size.file.includes(createHash('sha256').update(bytes).digest('hex').slice(0, 10)));
      assert.equal(bytes.indexOf(Buffer.from('EXIF')), -1, 'no original metadata (GPS, camera, dates)');
    }
  }
});

test('the build keeps the occasion photos (vite prunes marketing-media files missing from its manifests)', async () => {
  const config = await readFile(new URL('../vite.config.js', import.meta.url), 'utf8');
  assert.match(config, /"occasion-photos"/);
});
