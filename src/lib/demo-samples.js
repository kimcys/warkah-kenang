import { DEMO_SLUG, DEFAULT_DEMO_VARIANT, demoVariantOf } from "./demo-context.js";
export { DEMO_SLUG, DEFAULT_DEMO_VARIANT, DEMO_VARIANTS, currentDemoVariant } from "./demo-context.js";

// Repairs v2 metadata/known missing assets in place. IDs and guest interactions survive.
export const DEMO_SEED_ID = "__kenang-demo-samples-v3";
export const DEMO_PHOTOS = {
  "baju-melayu-dress": ["hero", "couple-1", "couple-2", "couple-3", "family-1", "family-2", "family-3", "decor", "venue-1", "venue-2", "reception-1", "reception-2"],
  "suit-dress": ["hero", "couple-1", "couple-2", "couple-3", "couple-4", "couple-5", "family-1", "family-2", "family-3", "details", "outdoor-1", "outdoor-2"]
};
const oldSuitFiles = { decor: "details", "venue-1": "outdoor-1", "venue-2": "outdoor-2", "reception-1": "couple-4", "reception-2": "couple-5" };
const names = ["Mak Long", "Danish", "Aina", "Kak Ita", "Abang Farid", "Nadia"];
const messages = [
  "Semoga bahagia selalu, Aiman & Alyana!",
  "Setiap detik bersama keluarga menjadi kenangan yang indah.",
  "Semoga rumah tangga ini sentiasa dipenuhi kasih sayang.",
  "Terima kasih kerana mengajak kami meraikan hari istimewa ini."
];

export function demoSamples(now = Date.now()) {
  const base = { slug: DEMO_SLUG, sample: true, status: "approved", hearts: 0, reactions: {}, comments: [] };
  return Object.entries(DEMO_PHOTOS).flatMap(([demoVariant, files]) => [
    ...files.map((file, index) => ({ ...base, demoVariant, id: `demo-sample-${demoVariant}-${file}`, type: "photo", name: names[index % names.length], message: messages[index % messages.length], sampleMessageKey: messages[index % messages.length], mediaUrl: `/demo-media/malay/${demoVariant}/${file}.webp`, createdAt: now - (index + 1) * 60000 })),
    { ...base, demoVariant, id: demoVariant === DEFAULT_DEMO_VARIANT ? "demo-sample-baju-wish-v2" : "demo-sample-suit-wish-v2", type: "message", name: "Kak Ita", message: "Semoga berkekalan hingga ke syurga.", sampleMessageKey: "Semoga berkekalan hingga ke syurga.", frame: "cream", createdAt: now - 900000 }
  ]);
}

/** Limited to identified demo seeds; never rewrites user submissions. */
export function demoSeedChanges(existing, now = Date.now(), { previousCatalog = false } = {}) {
  const rows = existing.map(row => {
    if (row.slug !== DEMO_SLUG || !row.sample || !String(row.id).startsWith("demo-sample-")) return row;
    const demoVariant = demoVariantOf(row), next = { ...row, demoVariant };
    delete next.variant;
    if (demoVariant === "suit-dress" && String(row.id).startsWith("demo-sample-suit-dress-")) {
      const file = row.id.slice("demo-sample-suit-dress-".length);
      if (oldSuitFiles[file] && row.mediaUrl === `/demo-media/malay/suit-dress/${file}.webp`) next.mediaUrl = `/demo-media/malay/suit-dress/${oldSuitFiles[file]}.webp`;
    }
    return next;
  });
  const writes = rows.filter((row, i) => row !== existing[i]);
  for (const sample of demoSamples(now)) {
    // A legacy alias retains its ID and interactions while taking the corrected file's slot.
    const found = rows.find(row => row.id === sample.id || (row.slug === DEMO_SLUG && row.sample && row.demoVariant === sample.demoVariant && row.type === sample.type && sample.mediaUrl && row.mediaUrl === sample.mediaUrl));
    // A completed v2 catalog proves missing rows were subsequently removed locally.
    if (!found && !previousCatalog) writes.push(sample);
  }
  return writes;
}

/** One atomic transaction across tabs. Removed samples stay removed after initialization. */
export function seedDemoSamples(db, slug) {
  if (slug !== DEMO_SLUG) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("memories", "readwrite");
    const records = transaction.objectStore("memories");
    const marker = records.get(DEMO_SEED_ID);
    marker.onsuccess = () => {
      if (marker.result) return;
      const oldMarker = records.get("__kenang-demo-samples-v2");
      oldMarker.onsuccess = () => {
        const request = records.index("slug").getAll(slug);
        request.onsuccess = () => {
          for (const row of demoSeedChanges(request.result, Date.now(), { previousCatalog: Boolean(oldMarker.result) })) records.put(row);
          records.put({ id: DEMO_SEED_ID, slug: "__demo_meta" });
        };
      };
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}
