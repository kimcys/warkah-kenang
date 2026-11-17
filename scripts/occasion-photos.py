#!/usr/bin/env python3
"""
Makes the cover photos for the home page's "Satu warkah untuk setiap majlis" phone (one per non-wedding kind of event) from the owner's
originals: crops each to the phone cover's shape (5:4), resizes to two widths without upscaling, saves WebP with NO metadata (no GPS,
camera or dates) and names each file with a hash of its content. Writes the files to public/marketing-media/ and the list of them to
src/lib/occasion-photos.json. The originals are never committed.

    python3 scripts/occasion-photos.py [folder-with-the-originals]      default: ../warkah-photos-originals/occasions

Crops are boxes (x0, y0, x1, y1) as fractions of the picture after rotating it upright; check a new crop by eye before using it.
"""
import hashlib, json, os, sys
from PIL import Image, ImageOps

ROOT = os.path.join(os.path.dirname(__file__), "..")
ORIG = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "..", "warkah-photos-originals", "occasions")
OUT = os.path.join(ROOT, "public", "marketing-media")
MANIFEST = os.path.join(ROOT, "src", "lib", "occasion-photos.json")

# kind: (original file, crop box, alt text in Malay (English is in i18n))
KINDS = {
    "birthday": ("birthday.JPG", (0.0, 0.30, 1.0, 0.895), "Keluarga bergambar bersama kek hari jadi di hadapan hiasan belon merah jambu"),
    "open_house": ("Rumah Terbuka.png", (0.0, 0.36, 1.0, 0.96), "Tetamu mengambil juadah di dewan rumah terbuka Hari Raya"),
    "corporate": ("Corporate.png", (0.0, 0.20, 1.0, 0.80), "Staf beratur mengambil makanan di jamuan pejabat"),
    "thanksgiving": ("Kesyukuran.jpg", (0.085, 0.0, 0.915, 1.0), "Keluarga dan sahabat menjamu kuih di ruang tamu"),
}
WIDTHS = [640, 1000]

os.makedirs(OUT, exist_ok=True)
manifest = {}
for kind, (name, box, alt) in KINDS.items():
    im = ImageOps.exif_transpose(Image.open(os.path.join(ORIG, name))).convert("RGB")
    W, H = im.size
    crop = im.crop((round(box[0] * W), round(box[1] * H), round(box[2] * W), round(box[3] * H)))
    sizes = []
    for w in sorted({min(w, crop.width) for w in WIDTHS}):
        h = round(crop.height * w / crop.width)
        small = crop.resize((w, h), Image.LANCZOS)
        tmp = os.path.join(OUT, "_tmp.webp")
        small.save(tmp, "WEBP", quality=82, method=6)  # no exif, no icc profile, nothing else is written
        digest = hashlib.sha256(open(tmp, "rb").read()).hexdigest()[:10]
        file = f"occ-{kind.replace('_', '-')}.{digest}.{w}.webp"
        os.replace(tmp, os.path.join(OUT, file))
        sizes.append({"w": w, "h": h, "file": file, "bytes": os.path.getsize(os.path.join(OUT, file))})
    manifest[kind] = {"alt": alt, "sizes": sizes}
    print(kind, [(s["w"], s["h"], s["bytes"] // 1024, "KB") for s in sizes])
with open(MANIFEST, "w") as f:
    json.dump(manifest, f, indent=2, ensure_ascii=False)
    f.write("\n")
print("wrote", MANIFEST)
