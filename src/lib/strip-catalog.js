// Immutable artwork identities (ids never change once saved). Legacy papers remain readable; this is the catalogue for new selections.
// Names are English in both languages; descriptions are Malay (shown through t()). `qr` marks the eight with matching QR stationery.
export const STRIP_DESIGNS = [
  { id: 'strip-pos-udara-v1', key: 'post', name: 'Airmail', description: 'Sempadan pos udara dan ruang tulisan tangan', paper: '#F5EDE0', photos: 3, qr: true },
  { id: 'strip-warta-pengantin-v1', key: 'news', name: 'Newspaper', description: 'Akhbar kenangan dengan nama dan tarikh majlis', paper: '#F5EDE0', photos: 3, qr: true },
  { id: 'strip-pas-pelepasan-v1', key: 'pass', name: 'Boarding Pass', description: 'Rekaan pas dengan kod bar hiasan, bukan kod akses', paper: '#F5EDE0', photos: 3, qr: true },
  { id: 'strip-tiket-wayang-v1', key: 'ticket', name: 'Cinema Ticket', description: 'Tiket kenangan dengan sempadan berlubang', paper: '#F5EDE0', photos: 4, qr: true },
  { id: 'strip-filem-negatif-v1', key: 'film', name: 'Film Negative', description: 'Filem gelap, nombor gambar dan lubang sproket', paper: '#1E1412', photos: 3, qr: true },
  { id: 'strip-tayangan-perdana-v1', key: 'premiere', name: 'Premiere', description: 'Filem marun dengan papan klap majlis', paper: '#6B2119', photos: 3, qr: true },
  { id: 'strip-lagu-kita-v1', key: 'music', name: 'Our Song', description: 'Rekaan pemain muzik hiasan; tiada lagu dimainkan', paper: '#F5EDE0', photos: 3, qr: true },
  { id: 'strip-polaroid-v1', key: 'prints', name: 'Polaroid', description: 'Cetakan putih, tulisan tangan dan tiket kenangan', paper: '#EFE4D2', photos: 3, qr: true },
  { id: 'strip-receipt-v1', key: 'receipt', name: 'Receipt', description: 'Resit kedai dengan senarai majlis, nama dan tarikh', paper: '#FBF8F2', photos: 3 },
  { id: 'strip-stamps-v1', key: 'stamps', name: 'Postage Stamps', description: 'Bingkai setem bergerigi di atas kertas marun', paper: '#4A1512', photos: 3 },
  { id: 'strip-photograph-v1', key: 'photograph', name: 'Photograph', description: 'Kad krim, bintang emas dan butiran majlis', paper: '#5A1A16', photos: 4 },
  { id: 'strip-torn-v1', key: 'torn', name: 'Torn Paper', description: 'Cetakan putih di atas kertas kelabu dan helaian terkoyak', paper: '#FBFAF7', photos: 3 },
  { id: 'strip-library-v1', key: 'library', name: 'Library Card', description: 'Kad perpustakaan dengan garisan biru dan lajur tarikh', paper: '#F4EFE6', photos: 3 },
  { id: 'strip-lace-v1', key: 'lace', name: 'Vintage Lace', description: 'Renda krim di kedua-dua tepi kertas coklat', paper: '#3A1F17', photos: 4 },
  { id: 'strip-favourite-v1', key: 'favourite', name: 'Favourite Moment', description: 'Kertas merah, setem putih dan petikan bertulis tangan', paper: '#B3262E', photos: 3 },
  { id: 'strip-gingham-v1', key: 'gingham', name: 'Gingham', description: 'Kotak-kotak merah jambu dan biru, sudut membulat', paper: '#FFFFFF', photos: 3 },
  { id: 'strip-save-point-v1', key: 'savepoint', name: 'Save Point', description: 'Skrin permainan retro dengan tetingkap gambar', paper: '#1E1B4B', photos: 3 },
  { id: 'strip-stripes-v1', key: 'stripes', name: 'Candy Stripes', description: 'Jalur karat dan krim dengan label nama', paper: '#FBF4EA', photos: 4 },
  { id: 'strip-confetti-v1', key: 'confetti', name: 'Confetti', description: 'Kertas putih bertabur konfeti berwarna', paper: '#FFFFFF', photos: 3 },
  { id: 'strip-passport-v1', key: 'passport', name: 'Passport Stamp', description: 'Bingkai bertitik dan cop pasport kenangan', paper: '#7A1F1F', photos: 4 },
  { id: 'strip-hearts-v1', key: 'hearts', name: 'Sweethearts', description: 'Hati berwarna-warni dan bingkai marun bertitik', paper: '#FDF1E6', photos: 4 },
  { id: 'strip-washi-v1', key: 'washi', name: 'Washi Tape', description: 'Kertas kraf, renda dan gambar berpita', paper: '#D8B48C', photos: 4 },
  { id: 'strip-admit-v1', key: 'admit', name: 'Admit One', description: 'Tiket hitam dengan butiran majlis', paper: '#6B2119', photos: 3 },
  { id: 'strip-magazine-v1', key: 'magazine', name: 'Magazine', description: 'Muka depan majalah dengan tajuk besar', paper: '#FFFDF9', photos: 3 },
  { id: 'strip-moment-v1', key: 'moment', name: 'The Moment', description: 'Jalur filem dengan nama menegak di tepi', paper: '#F1EBDD', photos: 4 },
  { id: 'strip-letters-v1', key: 'letters', name: 'Cut-out Letters', description: 'Huruf keratan berwarna di tepi kanan', paper: '#EDE3D3', photos: 3 },
  { id: 'strip-our-story-v1', key: 'ourstory', name: 'Our Story', description: 'Putih bersih dengan tulisan besar di bawah', paper: '#FFFFFF', photos: 3 },
  { id: 'strip-capture-v1', key: 'capture', name: 'Capture Today', description: 'Hitam berani dengan jalur kod bar hiasan', paper: '#0E0E0E', photos: 4 },
  { id: 'strip-happy-v1', key: 'happy', name: 'Happy Moment', description: 'Putih, sudut membulat dan bintang', paper: '#FFFFFF', photos: 4 },
  { id: 'strip-series-v1', key: 'series', name: 'Photo Series', description: 'Garis warna-warni dan tulisan menegak', paper: '#FFFFFF', photos: 4 }
];
export const DESIGNED_STRIP_IDS = STRIP_DESIGNS.map(d => d.id);
/** The first collection: what a new event offers until its host chooses. */
export const STARTER_STRIP_IDS = STRIP_DESIGNS.filter(d => d.qr).map(d => d.id);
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
