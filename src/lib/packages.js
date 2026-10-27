// What each package is called and costs in the app. Keep in step with shared/packages.ts, which is the API's source of truth.
// The ids "foto" and "penuh" stay as they are (existing events store them); only the names people see changed.
export const PACKAGE_INFO = {
  foto: { name: "Kenang Warkah", price: "RM79", blurb: "Foto, ucapan, suara, video 15 s", days: 14 },
  penuh: { name: "Kenang Warkah Penuh", price: "RM149", blurb: "+ boomerang, jalur 3 gambar, ZIP, video sorotan", days: 14 }
};

export const packageName = (id) => (PACKAGE_INFO[id] || PACKAGE_INFO.foto).name;
