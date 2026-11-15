// Immutable artwork identities. Legacy papers remain readable; this is the catalogue for new selections.
export const STRIP_DESIGNS = [
  { id: 'strip-pos-udara-v1', key: 'post', name: 'Pos Udara', description: 'Sempadan pos udara dan ruang tulisan tangan', paper: '#F5EDE0', photos: 3 },
  { id: 'strip-warta-pengantin-v1', key: 'news', name: 'Warta Pengantin', description: 'Akhbar kenangan dengan nama dan tarikh majlis', paper: '#F5EDE0', photos: 3 },
  { id: 'strip-pas-pelepasan-v1', key: 'pass', name: 'Pas Pelepasan', description: 'Rekaan pas dengan kod bar hiasan, bukan kod akses', paper: '#F5EDE0', photos: 3 },
  { id: 'strip-tiket-wayang-v1', key: 'ticket', name: 'Tiket Wayang', description: 'Tiket kenangan dengan sempadan berlubang', paper: '#F5EDE0', photos: 4 },
  { id: 'strip-filem-negatif-v1', key: 'film', name: 'Filem Negatif', description: 'Filem gelap, nombor gambar dan lubang sproket', paper: '#1E1412', photos: 3 },
  { id: 'strip-tayangan-perdana-v1', key: 'premiere', name: 'Tayangan Perdana', description: 'Filem marun dengan papan klap majlis', paper: '#6B2119', photos: 3 },
  { id: 'strip-lagu-kita-v1', key: 'music', name: 'Lagu Kita', description: 'Rekaan pemain muzik hiasan; tiada lagu dimainkan', paper: '#F5EDE0', photos: 3 },
  { id: 'strip-polaroid-v1', key: 'prints', name: 'Polaroid', description: 'Cetakan putih, tulisan tangan dan tiket kenangan', paper: '#EFE4D2', photos: 3 }
];
export const DESIGNED_STRIP_IDS = STRIP_DESIGNS.map(d => d.id);
export const stripDesign = id => STRIP_DESIGNS.find(d => d.id === id);
export const LEGACY_STRIP_IDS = ['strip-cream','strip-maroon','strip-soft','strip-accent','strip-white','strip-black','strip-blush','strip-sage','strip-navy','strip-gold','strip-film'];

/** An explicit proposal, not a migration. Replace the old strip group where it first occurred; preserve single-frame order. */
export function proposeStripAdoption(current, selected = DESIGNED_STRIP_IDS) {
  const designs = [...new Set(selected)].filter(id => DESIGNED_STRIP_IDS.includes(id));
  const result = []; let inserted = false;
  for (const id of current) {
    if (String(id).startsWith('strip')) { if (!inserted) { result.push(...designs); inserted = true; } }
    else result.push(id);
  }
  if (!inserted) result.push(...designs);
  return result;
}
