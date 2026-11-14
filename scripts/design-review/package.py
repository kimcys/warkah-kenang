"""Package the complete review below the upload limit without reducing image quality."""
from collections import Counter
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import base64
import hashlib
import json
import os
import re
import tempfile

ROOT = Path(__file__).resolve().parents[2] / 'docs' / 'redesign-review'
TARGET = ROOT / 'warkah-ui-review.zip'
LIMIT = 30_000_000
IMAGE = re.compile(r'data:image/(png|jpeg|jpg|webp|gif|avif|svg\+xml);base64,([a-zA-Z0-9+/=]+)')
EXTENSIONS = {'jpeg': 'jpg', 'svg+xml': 'svg'}
known = {}
for path in sorted((ROOT / 'assets').rglob('*')):
    if path.is_file():
        known[hashlib.sha256(path.read_bytes()).hexdigest()] = path

stats = Counter()
for path in sorted(ROOT.rglob('*.html')):
    original = path.read_text()

    def externalize(match):
        data = base64.b64decode(match[2], validate=True)
        digest = hashlib.sha256(data).hexdigest()
        if digest not in known:
            asset = ROOT / 'assets' / f'embedded-{digest[:24]}.{EXTENSIONS.get(match[1], match[1])}'
            asset.write_bytes(data)
            known[digest] = asset
            stats['new_shared_images'] += 1
        asset = known[digest]
        assert asset.read_bytes() == data, 'Embedded image content must stay identical'
        stats['embedded_references_replaced'] += 1
        return Path(os.path.relpath(asset, path.parent)).as_posix()

    optimized = IMAGE.sub(externalize, original)
    if optimized != original:
        path.write_text(optimized)
        stats['html_files_optimized'] += 1
        stats['html_bytes_removed'] += len(original.encode()) - len(optimized.encode())

manifest = json.loads((ROOT / 'manifest.json').read_text())
assert len(manifest) == 332
for entry in manifest:
    for key in ['html', 'image']:
        assert (ROOT / entry[key]).is_file(), f'Missing {key}: {entry[key]}'

# Archive only review material. Never include a previous archive inside the new one.
with tempfile.NamedTemporaryFile(prefix='.warkah-review-', suffix='.tmp', dir=ROOT, delete=False) as temp:
    temporary = Path(temp.name)
try:
    with ZipFile(temporary, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
        for path in sorted(ROOT.rglob('*')):
            if path.is_file() and path != temporary and path.suffix != '.zip':
                archive.write(path, 'warkah-ui-review/' + path.relative_to(ROOT).as_posix())
    with ZipFile(temporary) as archive:
        assert archive.testzip() is None, 'Archive integrity failed'
        stats['archive_files'] = len(archive.namelist())
        for entry in manifest:
            for key in ['html', 'image']:
                assert 'warkah-ui-review/' + entry[key] in archive.namelist()
    stats['archive_bytes'] = temporary.stat().st_size
    assert stats['archive_bytes'] < LIMIT, f'Archive exceeds {LIMIT:,}-byte upload limit'
    temporary.replace(TARGET)
finally:
    temporary.unlink(missing_ok=True)

print(json.dumps({**stats, 'screenshots': len(manifest), 'html_previews': len(manifest), 'under_30_mb': True}, indent=2))
