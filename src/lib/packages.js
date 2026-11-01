// What each package is called and costs in the app. Keep in step with shared/packages.ts, which is the API's source of truth.
// The ids "foto" and "penuh" stay as they are (existing events store them); only the names people see changed.
export const PACKAGE_INFO = {
  foto: { name: "Warkah Satu Majlis", price: "RM79", blurb: "Satu majlis, semua ciri", days: 14 },
  penuh: { name: "Warkah Dua Majlis", price: "RM149", blurb: "Dua majlis, semua ciri", days: 14 }
};

// Names for every package id, including the free tier, which exists only in the new API.
const NAMES = { preview: "Kenang Percuma", foto: PACKAGE_INFO.foto.name, penuh: PACKAGE_INFO.penuh.name };
export const packageName = (id) => NAMES[id] || NAMES.foto;
