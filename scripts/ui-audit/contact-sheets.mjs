// Thumbnail grids of every screenshot per area, so a whole area can be looked at in one image (and used as an overview in the guide).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, chromePath } from "./capture-core.mjs";

const OUT = process.env.OUT;
const manifest = JSON.parse(readFileSync(join(OUT, "manifest.json"), "utf8"));
mkdirSync(join(OUT, "sheets"), { recursive: true });
const browser = await chromium.launch({ executablePath: chromePath() });
const areas = [...new Set(manifest.map((m) => m.area))];
for (const area of areas) for (const device of ["mobile", "desktop"]) {
  const items = manifest.filter((m) => m.area === area && m.device === device);
  if (!items.length) continue;
  const w = device === "mobile" ? 200 : 420;
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:14px;background:#e8e0d4;font:12px/1.3 system-ui;display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start}figure{margin:0;width:${w}px}img{width:100%;display:block;border:1px solid #bba;max-height:${device === "mobile" ? 440 : 300}px;object-fit:cover;object-position:top}figcaption{padding:4px 2px;color:#3a2a22}</style>${items.map((m) => `<figure><img src="file://${join(OUT, m.file)}"><figcaption><b>${m.id}</b><br>${m.title}</figcaption></figure>`).join("")}`;
  const page = await browser.newPage({ viewport: { width: device === "mobile" ? 1500 : 1400, height: 800 } });
  writeFileSync(join(OUT, "sheets", `_${area}-${device}.html`), html);
  await page.goto(`file://${join(OUT, "sheets", `_${area}-${device}.html`)}`); await page.waitForTimeout(800);
  await page.screenshot({ path: join(OUT, "sheets", `${area}-${device}.jpg`), fullPage: true, type: "jpeg", quality: 80 });
  await page.close();
  console.log("sheet", area, device, items.length);
}
await browser.close();
