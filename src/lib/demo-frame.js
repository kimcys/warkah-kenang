// The demo's custom PNG is a device-local asset, separate from guest memories and limits.
const urls = new Map();
const db = () => new Promise((resolve, reject) => {
  const req = indexedDB.open("warkah-demo-assets", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("assets");
  req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
});
async function asset(key, mode = "readonly", value) {
  const database = await db();
  try {
    return await new Promise((resolve, reject) => {
      const tx = database.transaction("assets", mode), store = tx.objectStore("assets");
      const request = mode === "readonly" ? store.get(key) : value ? store.put(value, key) : store.delete(key);
      tx.oncomplete = () => resolve(request.result); tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally { database.close(); }
}
export async function demoFrameAt(version) {
  if (!/^demo-[a-f0-9-]{36}$/.test(version || "")) return null;
  if (!urls.has(version)) { const blob = await asset(version); if (blob instanceof Blob) urls.set(version, URL.createObjectURL(blob)); }
  return urls.get(version) || null;
}
export async function demoFrameInfo() {
  let current = await asset("frame");
  // Backward-compatible asset migration only; no existing memory or setting is rewritten.
  if (current instanceof Blob) {
    const version = `demo-${crypto.randomUUID()}`;
    await asset(version, "readwrite", current); current = { version }; await asset("frame", "readwrite", current);
  }
  return { frameOverlayVersion: current?.version || null, frameOverlayUrl: current?.version ? await demoFrameAt(current.version) : null };
}
export async function demoFrame(value) {
  if (arguments.length) {
    if (value) { const version = `demo-${crypto.randomUUID()}`; await asset(version, "readwrite", value); await asset("frame", "readwrite", { version }); }
    else await asset("frame", "readwrite", null);
  }
  return (await demoFrameInfo()).frameOverlayUrl;
}
export async function validateFramePng(file) {
  const fail = code => { throw Object.assign(new Error(code), { code }); };
  if (file.type !== "image/png") fail("unsupported_media");
  if (file.size > 1_500_000) fail("too_large");
  const image = await createImageBitmap(file).catch(() => fail("unsupported_media"));
  try {
    if (image.width < 600 || image.width > 2500 || Math.abs(image.width / image.height - .8) > .02) fail("bad_dimensions");
    const canvas = document.createElement("canvas"); canvas.width = image.width; canvas.height = image.height;
    const ctx = canvas.getContext("2d"); ctx.drawImage(image, 0, 0);
    const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = false; for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 255) { transparent = true; break; }
    if (!transparent) fail("needs_transparency");
  } finally { image.close(); }
}
