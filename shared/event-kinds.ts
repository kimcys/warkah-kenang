// What kind of celebration a wedding row is. The table is still called "weddings" (stored data and ids never change), but a row can be any
// event: a birthday, an open house, a company dinner. The guest page looks the same for every kind; only the words around it change
// (who is hosting, how many names, example event names) and the colours the host picks. Used by the app and by the API.

export const EVENT_KINDS = ["wedding", "birthday", "open_house", "corporate", "thanksgiving", "other"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export const DEFAULT_EVENT_KIND: EventKind = "wedding";

type Words = { ms: string; en: string };

export interface EventKindInfo {
  id: EventKind;
  /** The kind itself, for chips and cards. */
  label: Words;
  /** One line under the label on the creation card. */
  blurb: Words;
  /** Who is hosting, as a noun inside a sentence ("pengantin" / "the couple"). */
  host: Words;
  /** Weddings have two names ("Aiman & Alyana"); every other kind has one (a person, a family or a company). */
  twoNames: boolean;
  /** The label of the single name field (for weddings the two fields keep their own labels). */
  nameLabel: Words;
  namePlaceholder: string;
  /** The couple quiz ("Teka Pengantin") is about a couple, so it is offered for weddings only. */
  quiz: boolean;
  /** Suggested event names. They only fill the name field; nothing else depends on them. */
  ideas: string[];
}

export const EVENT_KIND_INFO: Record<EventKind, EventKindInfo> = {
  wedding: {
    id: "wedding",
    label: { ms: "Perkahwinan", en: "Wedding" },
    blurb: { ms: "Akad, resepsi, pertunangan atau mana-mana upacara.", en: "Solemnisation, reception, engagement or any ceremony." },
    host: { ms: "pengantin", en: "the couple" },
    twoNames: true,
    nameLabel: { ms: "Pengantin", en: "Couple" },
    namePlaceholder: "Aiman",
    quiz: true,
    ideas: ["Majlis Akad Nikah", "Majlis Resepsi", "Majlis Bertandang", "Akad & Resepsi", "Pertunangan", "Merisik", "Guo Da Li 过大礼", "Tea Ceremony 敬茶", "Wedding Banquet 喜宴", "Gatecrashing", "Nichayathartham", "Mehendi", "Sangeet", "Wedding Reception", "Civil Ceremony", "Church Wedding", "திருமணம்", "Anand Karaj", "婚礼", "Majlis Perkahwinan"]
  },
  birthday: {
    id: "birthday",
    label: { ms: "Hari jadi", en: "Birthday" },
    blurb: { ms: "Hari jadi anak, ibu bapa atau sahabat.", en: "A child's, a parent's or a friend's birthday." },
    host: { ms: "tuan rumah", en: "the host" },
    twoNames: false,
    nameLabel: { ms: "Nama yang diraikan", en: "Who is celebrating" },
    namePlaceholder: "Mei Ling",
    quiz: false,
    ideas: ["Majlis Hari Jadi", "Hari Jadi Pertama", "Hari Jadi ke-30", "Sweet 16", "Hari Jadi ke-60"]
  },
  open_house: {
    id: "open_house",
    label: { ms: "Rumah terbuka", en: "Open house" },
    blurb: { ms: "Hari raya, perayaan atau pindah rumah.", en: "A festive open house or a housewarming." },
    host: { ms: "tuan rumah", en: "the host" },
    twoNames: false,
    nameLabel: { ms: "Nama keluarga atau tuan rumah", en: "Family or host name" },
    namePlaceholder: "Keluarga Rajan",
    quiz: false,
    ideas: ["Rumah Terbuka Aidilfitri", "Rumah Terbuka Deepavali", "Rumah Terbuka Tahun Baru Cina", "Rumah Terbuka Krismas", "Majlis Pindah Rumah"]
  },
  corporate: {
    id: "corporate",
    label: { ms: "Korporat", en: "Corporate" },
    blurb: { ms: "Makan malam tahunan, hari keluarga atau pelancaran.", en: "Annual dinners, family days or launches." },
    host: { ms: "penganjur", en: "the organiser" },
    twoNames: false,
    nameLabel: { ms: "Nama syarikat atau penganjur", en: "Company or organiser" },
    namePlaceholder: "Syarikat Contoh",
    quiz: false,
    ideas: ["Makan Malam Tahunan", "Hari Keluarga", "Pelancaran Produk", "Majlis Anugerah", "Majlis Persaraan"]
  },
  thanksgiving: {
    id: "thanksgiving",
    label: { ms: "Kesyukuran", en: "Thanksgiving" },
    blurb: { ms: "Kesyukuran, aqiqah atau doa selamat.", en: "A thanksgiving, an aqiqah or a prayer gathering." },
    host: { ms: "tuan rumah", en: "the host" },
    twoNames: false,
    nameLabel: { ms: "Nama keluarga atau tuan rumah", en: "Family or host name" },
    namePlaceholder: "Keluarga Hakim",
    quiz: false,
    ideas: ["Majlis Kesyukuran", "Majlis Aqiqah", "Majlis Cukur Jambul", "Majlis Doa Selamat", "Full Moon 满月"]
  },
  other: {
    id: "other",
    label: { ms: "Lain-lain", en: "Other" },
    blurb: { ms: "Graduasi, reunion, ulang tahun dan lain-lain.", en: "Graduations, reunions, anniversaries and more." },
    host: { ms: "tuan rumah", en: "the host" },
    twoNames: false,
    nameLabel: { ms: "Nama tuan rumah atau majlis", en: "Host or event name" },
    namePlaceholder: "Kelas 2006",
    quiz: false,
    ideas: ["Majlis Graduasi", "Reunion", "Ulang Tahun Perkahwinan", "Majlis Persaraan"]
  }
};

export const isEventKind = (value: unknown): value is EventKind => typeof value === "string" && (EVENT_KINDS as readonly string[]).includes(value);
export const kindOf = (value: unknown): EventKind => (isEventKind(value) ? value : DEFAULT_EVENT_KIND);
export const kindInfo = (value: unknown): EventKindInfo => EVENT_KIND_INFO[kindOf(value)];

/** "Aiman & Alyana" for a wedding with two names, otherwise just the one name. Never "Mei Ling & ". */
export function displayNames(first: unknown, second?: unknown): string {
  const a = String(first ?? "").trim();
  const b = String(second ?? "").trim();
  return a && b ? `${a} & ${b}` : a || b;
}
