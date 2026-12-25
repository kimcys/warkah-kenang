#!/usr/bin/env python3
"""Build local marketing crops from the supplied wedding WebPs (no upload).

Run from any directory:
python3 scripts/marketing-photos.py --original-archive '/path/to/Aiman & Alyana-1-001.zip'
Preserves slot shapes, adds a native-resolution candidate, and strips metadata.
Never upsizes a source or trades wedding detail for an arbitrary thumbnail budget.
"""
import hashlib
import io
import json
import argparse
from pathlib import Path
from zipfile import ZipFile
from PIL import Image, ImageOps, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "src/lib/site-photos.json"
OUT = ROOT / "public/marketing-media"
BAJU = "baju-melayu-dress/"
SUIT = "suit-dress/"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--original-archive', type=Path, required=True,
                    help='Read-only photographer JPEG archive; prevents silently downgrading to demo copies')
args = parser.parse_args()
original_map = json.loads((ROOT / 'scripts/marketing-photo-originals.json').read_text())

def photo_source(source):
    demo = ImageOps.exif_transpose(Image.open(ROOT / 'public/demo-media/malay' / (source + '.webp'))).convert('RGB')
    original = original_map.get(source)
    if not original:
        return demo, False
    with ZipFile(args.original_archive) as archive:
        raw = archive.read(original['file'])
    assert hashlib.sha256(raw).hexdigest() == original['sha256'], 'Original source identity changed'
    image = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
    # This is the exact approved frame, not another photo from the same wedding.
    difference = ImageStat.Stat(ImageChops.difference(image.resize((64, 64)), demo.resize((64, 64))))
    assert sum(difference.mean) / 3 < 2, 'Original does not match the approved demo photo'
    return image, True
# Slot names are retained for existing consumers; alt text describes the new photo.
# The two packs exchange their original marketing positions, rather than removing one.
SLOTS = {
    "letter": (SUIT + "hero", "Pengantin bersut hitam dan bergaun putih di pelamin berbunga", (0.5, 0.6)),
    "print": (SUIT + "couple-1", "Pengantin bersut hitam dan bergaun putih berpegangan tangan di pelamin", (0.5, 0.8)),
    "tv": (BAJU + "hero", "Pengantin lelaki dan perempuan di pelamin putih yang dihias bunga", (0.5, 0.6)),
    "strip1": (SUIT + "couple-1", "Pengantin bersut hitam dan bergaun putih berpegangan tangan di pelamin", (0.5, 0.75)),
    "strip2": (BAJU + "couple-3", "Pengantin duduk bersama di hadapan pintu kayu", (0.5, 0.65)),
    "strip3": (SUIT + "couple-3", "Pengantin bersut hitam dan bergaun putih duduk di sofa pelamin", (0.5, 0.65)),
    "strip4": (BAJU + "couple-1", "Pengantin berbaju putih berpegangan tangan di bawah lampu taman", (0.5, 0.8)),
    "bw-steps": (SUIT + "couple-3", "Pengantin bersut hitam dan bergaun putih duduk di sofa pelamin", (0.5, 0.5)),
    "cake": (SUIT + "couple-1", "Pengantin bersut hitam dan bergaun putih berpegangan tangan di pelamin", (0.5, 0.5)),
    "hands-close": (BAJU + "couple-3", "Pengantin duduk bersama di hadapan pintu kayu", (0.5, 0.5)),
    "hands-stage": (SUIT + "hero", "Pengantin bersut hitam dan bergaun putih di pelamin berbunga", (0.5, 0.5)),
    "park-sitting": (BAJU + "hero", "Pengantin lelaki dan perempuan di pelamin putih yang dihias bunga", (0.5, 0.5)),
    "park-standing": (BAJU + "couple-1", "Pengantin berbaju putih berpegangan tangan di bawah lampu taman", (0.5, 0.8)),
    "pelamin-wide": (SUIT + "hero", "Pengantin bersut hitam dan bergaun putih di pelamin berbunga", (0.5, 0.5)),
    "sofa-kiss": (BAJU + "couple-3", "Pengantin duduk bersama di hadapan pintu kayu", (0.5, 0.5)),
    "sofa-wide": (BAJU + "hero", "Pengantin lelaki dan perempuan di pelamin putih yang dihias bunga", (0.5, 0.5)),
    "standing": (BAJU + "couple-1", "Pengantin berbaju putih berpegangan tangan di bawah lampu taman", (0.5, 0.8)),
}

manifest = json.loads(MANIFEST.read_text())
assert set(SLOTS) == set(manifest), "Every marketing slot needs a supplied wedding photo"
OUT.mkdir(parents=True, exist_ok=True)
for slot, (source, alt, center) in SLOTS.items():
    image, from_original = photo_source(source)
    base = manifest[slot]["sizes"][0]
    ratio = base["w"] / base["h"]
    native_width = min(image.width, int(image.height * ratio), 1920)
    base_widths = (640, 1280) if slot == 'letter' else (480, 960, 1360) if slot in {'tv', 'pelamin-wide', 'sofa-wide'} else (480, 960) if slot in {'print', 'strip1', 'strip2', 'strip3', 'strip4'} else (480, 800)
    targets = {width for width in base_widths if width <= native_width}
    if native_width > 1280:
        targets.add(1280)
    targets.add(native_width)
    sizes = []
    for width in sorted(targets):
        height = round(width / ratio)
        assert width <= image.width and height <= image.height, "Do not upscale a supplied photo"
        crop = ImageOps.fit(image, (width, height), method=Image.Resampling.LANCZOS, centering=center)
        encoded = io.BytesIO()
        crop.save(encoded, "WEBP", quality=92, method=6)
        data = encoded.getvalue()
        digest = hashlib.sha256(data).hexdigest()[:10]
        file = f"{slot}.{digest}.{width}.webp"
        (OUT / file).write_bytes(data)
        sizes.append({"w": width, "h": height, "file": file, "bytes": len(data)})
    manifest[slot] = {"alt": alt, "source": "/demo-media/malay/" + source + ".webp",
                      "sourceWidth": image.width, "sourceHeight": image.height,
                      "fromPhotographerOriginal": from_original, "quality": 92, "sizes": sizes}
MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
print(f"Generated {sum(len(m['sizes']) for m in manifest.values())} local WebPs for {len(manifest)} marketing slots")
