// "19:00" as people say it: "7.00 malam" in Malay, "7:00 PM" in English.
export function timeLabel(hhmm, lang = "ms") {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm ?? ""));
  if (!m) return "";
  const h = Number(m[1]);
  const twelve = h % 12 || 12;
  if (lang === "en") return `${twelve}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
  const period = h < 12 ? "pagi" : h < 15 ? "tengah hari" : h < 19 ? "petang" : "malam";
  return `${twelve}.${m[2]} ${period}`;
}
