// Approved, metadata-free website photos copied at small sizes into public/demo-media.
// Fixed ids plus an atomic IndexedDB marker make first-run samples safe across tabs and refreshes.
export const DEMO_SLUG = "demo";
export const DEMO_SEED_ID = "__kenang-demo-samples-v1";

export function demoSamples(now = Date.now()) {
  const base = { slug: DEMO_SLUG, sample: true, status: "approved", hearts: 0, reactions: {}, comments: [] };
  return [
    { ...base, id: "demo-sample-cake-v1", type: "photo", name: "Mak Long", message: "Manisnya hari ini. Semoga bahagia selalu, Aiman & Alyana!", sampleMessageKey: "Manisnya hari ini. Semoga bahagia selalu, Aiman & Alyana!", mediaUrl: "/demo-media/cake.webp", createdAt: now - 60000 },
    { ...base, id: "demo-sample-garden-v1", type: "photo", name: "Danish", message: "Seronok dapat berkumpul bersama keluarga dan sahabat pada hari istimewa ini. Dari senyuman di pelamin hingga gelak tawa di meja makan, setiap detik menjadi kenangan. Semoga Aiman dan Alyana sentiasa saling menjaga, terus ketawa bersama, dan menemui kebahagiaan dalam perkara kecil setiap hari. Terima kasih kerana mengajak kami meraikan permulaan cerita kalian.", mediaUrl: "/demo-media/garden.webp", createdAt: now - 120000 },
    { ...base, id: "demo-sample-steps-v1", type: "photo", name: "Aina", message: "Langkah pertama menuju kenangan seumur hidup.", sampleMessageKey: "Langkah pertama menuju kenangan seumur hidup.", mediaUrl: "/demo-media/steps.webp", createdAt: now - 180000 },
    { ...base, id: "demo-sample-wish-v1", type: "message", name: "Kak Ita", message: "Semoga berkekalan hingga ke syurga.", sampleMessageKey: "Semoga berkekalan hingga ke syurga.", frame: "cream", createdAt: now - 240000 }
  ];
}

/** Called only by the local demo store. Reads and inserts share one transaction across tabs. */
export function seedDemoSamples(db, slug) {
  if (slug !== DEMO_SLUG) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("memories", "readwrite");
    const records = transaction.objectStore("memories");
    const marker = records.get(DEMO_SEED_ID);
    marker.onsuccess = () => {
      if (marker.result) return;
      for (const sample of demoSamples()) {
        const existing = records.get(sample.id);
        existing.onsuccess = () => { if (!existing.result) records.add(sample); };
      }
      records.add({ id: DEMO_SEED_ID, slug: "__demo_meta" });
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}
