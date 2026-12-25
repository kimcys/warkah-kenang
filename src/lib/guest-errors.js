// What a guest is told when something they sent fails, and whether trying again could possibly help. Pure functions, tested without a
// browser. The messages are Malay (the source language of the app): the screens pass them through t(), so every text here MUST
// also exist in i18n-en.js (a test checks that).
//
// Errors arrive in three shapes: from the new API (a `.code` such as "photo_limit" and a `.status`), from the older Firebase store
// (only a `.status`), and from the network itself (fetch throws a TypeError before any answer exists).

const MSG = {
  network: "Tiada sambungan internet. Semak sambungan anda dan cuba lagi.",
  busy: "Terlalu ramai menghantar serentak. Sila cuba lagi selepas seminit.",
  wallClosed: "Dinding majlis ini sudah ditutup, jadi kenangan baharu tidak lagi diterima.",
  uploadsClosed: "Pasangan telah menutup muat naik buat masa ini.",
  uploadsNotYet: "Muat naik belum dibuka. Ia dibuka sehari sebelum majlis.",
  uploadsEnded: "Tempoh muat naik majlis ini telah tamat.",
  earlyLimit: "Sehari sebelum majlis hanya sedikit kiriman diterima. Sila hantar semula pada hari majlis.",
  earlyLimitShort: "Had sebelum hari majlis dicapai",
  earlyLeft: "Baki {n} kiriman sebelum hari majlis",
  memoryLimit: "Had kiriman majlis percuma telah dicapai. Anda masih boleh melihat kenangan, memberi reaksi dan komen.",
  memoriesLeft: "Baki {n} kiriman keseluruhan",
  memoryLimitShort: "Had kiriman percuma dicapai",
  photoLimit: "Had gambar untuk majlis ini telah dicapai. Anda masih boleh menghantar ucapan atau nota suara.",
  wallFull: "Dinding majlis ini sudah penuh dan tidak boleh menerima kenangan lagi.",
  dailyLimit: "Majlis ini sudah menerima banyak fail hari ini. Anda masih boleh menghantar ucapan, atau cuba hantar fail ini esok.",
  notInPackage: "Jenis kenangan ini tidak tersedia untuk majlis ini.",
  tooLarge: "Fail terlalu besar. Cuba gambar atau klip yang lebih kecil atau lebih pendek.",
  unsupported: "Format fail ini tidak disokong. Cuba gambar atau klip lain.",
  notFound: "Majlis ini tidak dijumpai. Semak pautan atau kod pada standee.",
  incomplete: "Kenangan ini tidak lengkap. Semak dan cuba lagi.",
  authorization: "Kiriman ini tidak dibenarkan. Semak akses majlis dengan pengantin sebelum mencuba lagi.",
  server: "Pelayan sedang sibuk. Cuba lagi sebentar.",
  sendFailed: "Maaf, tidak dapat menghantar. Cuba lagi.",
  commentBusy: "Terlalu banyak komen. Cuba lagi sebentar.",
  commentFailed: "Komen tidak dapat dihantar.",
  reactBusy: "Terlalu banyak reaksi. Cuba lagi sebentar.",
  reactFailed: "Reaksi tidak dapat dihantar. Cuba lagi.",
  gone: "Kenangan ini sudah tiada.",
  photosLeftOne: "Baki 1 gambar",
  photosLeft: "Baki {n} gambar",
  photoLimitShort: "Had gambar telah dicapai"
};

/** Every Malay text this module can return, so a test can prove each has an English version. */
export const GUEST_ERROR_TEXTS = Object.values(MSG);

/** A failure to reach the server at all (offline, a dropped connection, a timeout): fetch throws a TypeError, or the request is aborted. */
const isNetwork = (err) => err instanceof TypeError || err?.name === "TypeError" || err?.name === "AbortError" || err?.name === "TimeoutError";

/**
 * The reason, in one word, from whichever shape of error arrived. The API's code wins over the status, because several different
 * reasons share 403.
 */
function reason(err) {
  if (isNetwork(err)) return "network";
  const code = err?.code;
  const status = err?.status;
  if (code === "daily_limit") return "dailyLimit";
  if (code === "slow_down" || code === "rate_limited" || status === 429) return "busy";
  if (code === "expired" || status === 410) return "wallClosed";
  if (code === "uploads_closed") return "uploadsClosed";
  if (code === "uploads_not_yet") return "uploadsNotYet";
  if (code === "uploads_ended") return "uploadsEnded";
  if (code === "early_limit") return "earlyLimit";
  if (code === "memory_limit") return "memoryLimit";
  if (code === "photo_limit") return "photoLimit";
  if (code === "event_full") return "wallFull";
  if (code === "not_in_package") return "notInPackage";
  if (code === "too_large" || status === 413) return "tooLarge";
  if (code === "unsupported_media" || status === 415) return "unsupported";
  if (code === "not_found" || status === 404) return "notFound";
  if (["invalid_input", "file_required", "file_not_allowed"].includes(code) || status === 400) return "incomplete";
  if (["permission-denied", "unauthenticated"].includes(code) || status === 401 || status === 403) return "authorization";
  if (typeof status === "number" && status >= 500) return "server";
  return "other";
}

/** Reasons where sending again cannot work, so the screen keeps the explanation and switches the button off. */
const FINAL = new Set(["dailyLimit", "wallClosed", "uploadsClosed", "uploadsNotYet", "uploadsEnded", "earlyLimit", "photoLimit", "memoryLimit", "wallFull", "notInPackage", "notFound", "authorization", "tooLarge", "unsupported", "incomplete"]);

/** For a memory that failed to send: { text, final, kind }. `final` means trying again is pointless; `kind` is the reason in one word. */
export function uploadError(err) {
  const r = reason(err);
  const text = { dailyLimit: MSG.dailyLimit, memoryLimit: MSG.memoryLimit, network: MSG.network, busy: MSG.busy, wallClosed: MSG.wallClosed, uploadsClosed: MSG.uploadsClosed, uploadsNotYet: MSG.uploadsNotYet, uploadsEnded: MSG.uploadsEnded, earlyLimit: MSG.earlyLimit, photoLimit: MSG.photoLimit,
    wallFull: MSG.wallFull, notInPackage: MSG.notInPackage, tooLarge: MSG.tooLarge, unsupported: MSG.unsupported, notFound: MSG.notFound,
    incomplete: MSG.incomplete, authorization: MSG.authorization, server: MSG.server }[r] ?? MSG.sendFailed;
  return { text, final: FINAL.has(r), kind: r };
}

/** For a comment that failed to send. */
export function commentError(err) {
  const r = reason(err);
  const text = { network: MSG.network, busy: MSG.commentBusy, wallClosed: MSG.wallClosed, notFound: MSG.gone, server: MSG.server }[r] ?? MSG.commentFailed;
  return { text, final: r === "wallClosed" || r === "notFound" };
}

/** For a reaction that failed to send. */
export function reactionError(err) {
  const r = reason(err);
  const text = { network: MSG.network, busy: MSG.reactBusy, wallClosed: MSG.wallClosed, notFound: MSG.gone, server: MSG.server }[r] ?? MSG.reactFailed;
  return { text, final: r === "wallClosed" || r === "notFound" };
}

/**
 * What the "choose a way to share" screen shows about room, from the server's { open, photoCap, photosLeft }. Told up front, so a guest
 * is never walked through taking and framing a photo only to be refused at the end. Photos only: wishes and voice notes are never capped.
 *   closed         the couple has closed uploads: everything is off
 *   photosBlocked  no photo places left (or closed): the photo ways are off, the others stay
 *   label          a short line for the photo ways ("Baki 7 gambar"), with `labelVars` for the {n}
 *   note           a longer explanation to show above the choices
 * With no information (an older event, or the request failed) nothing is shown or switched off: the server still decides.
 */
export function capacityView(cap) {
  const none = { closed: false, photosBlocked: false, label: "", labelVars: {}, note: "" };
  if (!cap) return none;
  if (cap.open === false) return { ...none, closed: true, photosBlocked: true, note: cap.phase === "not_yet" ? MSG.uploadsNotYet : cap.phase === "ended" ? MSG.uploadsEnded : MSG.uploadsClosed };
  // The day before the majlis only a few memories are accepted in all. Whichever runs out first is what the guest is told.
  if (typeof cap.earlyLeft === "number" && cap.earlyLeft <= (typeof cap.memoriesLeft === "number" ? cap.memoriesLeft : Infinity)) {
    if (cap.earlyLeft <= 0) return { ...none, allBlocked: true, photosBlocked: true, label: MSG.earlyLimitShort, note: MSG.earlyLimit };
    return { ...none, label: MSG.earlyLeft, labelVars: { n: cap.earlyLeft } };
  }
  if (typeof cap.memoriesLeft === "number") {
    if (cap.memoriesLeft <= 0) return { ...none, allBlocked: true, photosBlocked: true, label: MSG.memoryLimitShort, note: MSG.memoryLimit };
    return { ...none, label: MSG.memoriesLeft, labelVars: { n: cap.memoriesLeft } };
  }
  if (typeof cap.photosLeft === "number") {
    if (cap.photosLeft <= 0) return { ...none, photosBlocked: true, label: MSG.photoLimitShort, note: MSG.photoLimit };
    return { ...none, label: cap.photosLeft === 1 ? MSG.photosLeftOne : MSG.photosLeft, labelVars: { n: cap.photosLeft } };
  }
  return none;
}
