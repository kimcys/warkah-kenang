// What a guest (or the couple looking at their own page) is told about the upload schedule: closed by the couple, not open yet, ended, or
// limited the day before. The server decides (api/src/lib/access.ts) and sends `uploadsOpen`, `uploadsPhase`, `uploadsOpensOn`,
// `uploadsClosesOn` and `uploadsEarlyCap`; legacy and demo events send none of them, so nothing is shown for those.
import { t } from "./i18n.js";

/** For an event whose uploads are closed right now: { kind, title, text }. null when uploads are open (or the event does not say). */
export function uploadsNotice(event) {
  if (!event || event.uploadsOpen !== false) return null;
  if (event.uploadsPhase === "not_yet") {
    return { kind: "not_yet", title: t("Muat naik belum dibuka"), text: t("Muat naik dibuka pada {date}, sehari sebelum majlis. Anda masih boleh melihat dinding.", { date: event.uploadsOpensOn || "" }) };
  }
  if (event.uploadsPhase === "ended") {
    return { kind: "ended", title: t("Muat naik telah ditutup"), text: t("Tempoh muat naik majlis ini telah tamat. Anda masih boleh melihat dinding dan memberi reaksi.") };
  }
  return { kind: "off", title: t("Muat naik ditutup"), text: t("Pengantin telah menutup muat naik. Anda masih boleh melihat dinding dan memberi reaksi.") };
}

/** The day before the majlis: uploads are open but limited. null at any other time. */
export function earlyNote(event) {
  if (!event || event.uploadsOpen === false || event.uploadsPhase !== "early") return null;
  return t("Sehari sebelum majlis, hanya {n} kiriman diterima daripada semua tetamu. Pada hari majlis tiada had.", { n: event.uploadsEarlyCap ?? 10 });
}
