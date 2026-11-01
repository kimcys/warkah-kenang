#!/usr/bin/env python3
"""
Makes the website's photos from the couple's originals: crops each slot to its shape, resizes to a few widths, saves as WebP with NO
metadata (no GPS, camera or dates), and names each file with a hash of its content so it can be cached for good. Writes the files to
./site-photos-out/ (git-ignored; upload them to R2 under site/) and the list of them to src/lib/site-photos.json (committed).

    python3 scripts/site-photos.py [folder-with-the-originals]      default: ../warkah-photos-originals

The originals are never copied into the repo and never uploaded. Crops are boxes (x0, y0, x1, y1) as fractions of the picture after
rotating it upright; check a new crop by eye before using it.
"""
import hashlib, json, os, sys
from PIL import Image, ImageOps

ORIG = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "..", "warkah-photos-originals")
OUT = os.path.join(os.path.dirname(__file__), "..", "site-photos-out")
MANIFEST = os.path.join(os.path.dirname(__file__), "..", "src", "lib", "site-photos.json")

# slot: (original file, crop box, widths, alt text in Malay (the interface text; English is in i18n))
SLOTS = {
    "letter": ("AAP-528.JPG", (0.0, 0.22, 1.0, 0.97), [640, 1280], "Pengantin lelaki dan perempuan di pelamin putih yang dihias bunga"),
    "print": ("AAP-499.JPG", (0.0, 0.05, 1.0, 0.883), [480, 960], "Pengantin berdiri bersama di hadapan hiasan bunga putih"),
    "tv": ("AAP-503.JPG", (0.0, 0.15, 1.0, 0.99), [960, 1360], "Pengantin lelaki dan perempuan berpegangan tangan di hadapan pelamin bunga putih"),
    "strip1": ("AAP-316.JPG", (0.0, 0.05, 1.0, 0.717), [480, 960], "Pengantin memotong kek bersama"),
    "strip2": ("AAP-541.JPG", (0.0, 0.22, 1.0, 0.887), [480, 960], "Pengantin lelaki memegang tangan pengantin perempuan di atas sofa"),
    "strip3": ("AAP-580.JPG", (0.0, 0.20, 1.0, 0.867), [480, 960], "Pengantin lelaki dan perempuan berhadapan sambil memegang jambangan bunga"),
    "strip4": ("AAP-632.JPG", (0.0, 0.25, 1.0, 0.917), [480, 960], "Pengantin berdiri bersama di taman yang rendang"),
    # v2 designs use whole frames (no crop), named as in the design files; portrait 480/800, landscape 960/1360
    "bw-steps": ("AAP-143.JPG", (0, 0, 1, 1), [480, 800], "Pengantin menuruni tangga di dalam dewan, gambar hitam putih"),
    "cake": ("AAP-316.JPG", (0, 0, 1, 1), [480, 800], "Pengantin memotong kek bersama"),
    "hands-close": ("AAP-719.JPG", (0, 0, 1, 1), [480, 800], "Tangan pengantin berpegangan dengan jambangan bunga merah jambu"),
    "hands-stage": ("AAP-580.JPG", (0, 0, 1, 1), [480, 800], "Pengantin lelaki dan perempuan berhadapan sambil memegang jambangan bunga"),
    "park-sitting": ("AAP-727.JPG", (0, 0, 1, 1), [480, 800], "Pengantin lelaki dan perempuan duduk bersebelahan di taman"),
    "park-standing": ("AAP-632.JPG", (0, 0, 1, 1), [480, 800], "Pengantin berdiri bersama di taman yang rendang"),
    "pelamin-wide": ("AAP-503.JPG", (0, 0, 1, 1), [960, 1360], "Pengantin lelaki dan perempuan berpegangan tangan di hadapan pelamin bunga putih"),
    "sofa-kiss": ("AAP-541.JPG", (0, 0, 1, 1), [480, 800], "Pengantin lelaki mencium tangan pengantin perempuan di atas sofa"),
    "sofa-wide": ("AAP-528.JPG", (0, 0, 1, 1), [960, 1360], "Pengantin lelaki dan perempuan di atas sofa putih dikelilingi bunga"),
    "standing": ("AAP-499.JPG", (0, 0, 1, 1), [480, 800], "Pengantin berdiri bersama di hadapan hiasan bunga putih"),
}

os.makedirs(OUT, exist_ok=True)
manifest = {}
for slot, (name, box, widths, alt) in SLOTS.items():
    im = ImageOps.exif_transpose(Image.open(os.path.join(ORIG, name))).convert("RGB")
    W, H = im.size
    crop = im.crop((round(box[0] * W), round(box[1] * H), round(box[2] * W), round(box[3] * H)))
    sizes = []
    for w in widths:
        h = round(crop.height * w / crop.width)
        small = crop.resize((w, h), Image.LANCZOS)
        tmp = os.path.join(OUT, "_tmp.webp")
        small.save(tmp, "WEBP", quality=80, method=6)  # no exif, no icc profile, nothing else is written
        digest = hashlib.sha256(open(tmp, "rb").read()).hexdigest()[:10]
        file = f"{slot}.{digest}.{w}.webp"
        os.replace(tmp, os.path.join(OUT, file))
        sizes.append({"w": w, "h": h, "file": file, "bytes": os.path.getsize(os.path.join(OUT, file))})
    manifest[slot] = {"alt": alt, "sizes": sizes}
    print(slot, [(s["w"], s["bytes"] // 1024, "KB") for s in sizes])
json.dump(manifest, open(MANIFEST, "w"), indent=2, ensure_ascii=False)
print("wrote", MANIFEST)
