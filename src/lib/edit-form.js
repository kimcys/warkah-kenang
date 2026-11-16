// Checks and payloads for the couple's edit screen (src/screens/edit.js). Pure, so they are tested without a browser.
// The server is the authority (api/src/lib/validate.ts); these give quick feedback in the couple's language.
import { kindInfo } from "../../shared/event-kinds.ts";
import { t } from "./i18n.js";

const text = (v) => String(v ?? "").trim();
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
const HASHTAG = /^#?[A-Za-z0-9_]{2,30}$/;

function limit(errors, key, value, max) {
  if (value.length > max) errors[key] = t("Terlalu panjang (maksimum {max} aksara).", { max });
}

/** A date that was already saved may stay (even if it is now past); a changed date must not be in the past. */
function checkDate(errors, key, value, saved, today, { required }) {
  if (!value) { if (required) errors[key] = t("Pilih tarikh majlis."); return; }
  if (!isDate(value)) errors[key] = t("Pilih tarikh yang sah.");
  else if (value !== (saved || "") && value < today) errors[key] = t("Tarikh itu sudah lepas.");
}

/** The couple's details. `saved` is the wedding as loaded, so an unchanged past date is not flagged. */
export function validateWeddingEdit(v, saved, today) {
  /** @type {Record<string, string>} */
  const errors = {};
  // A wedding keeps two names; any other kind of event has one (a person, a family or a company).
  const two = kindInfo(saved?.kind).twoNames;
  const partner1 = text(v.partner1), partner2 = two ? text(v.partner2) : "";
  const partner1Full = text(v.partner1Full), partner2Full = two ? text(v.partner2Full) : "";
  const weddingDate = text(v.weddingDate), venue = text(v.venue), address = text(v.address);
  if (!partner1) errors.partner1 = two ? t("Isi panggilan pengantin.") : t("Isi nama untuk majlis ini."); else limit(errors, "partner1", partner1, 60);
  if (two) { if (!partner2) errors.partner2 = t("Isi panggilan pengantin."); else limit(errors, "partner2", partner2, 60); }
  limit(errors, "partner1Full", partner1Full, 100);
  limit(errors, "partner2Full", partner2Full, 100);
  limit(errors, "venue", venue, 120);
  limit(errors, "address", address, 200);
  checkDate(errors, "weddingDate", weddingDate, saved?.weddingDate, today, { required: true });
  return {
    ok: Object.keys(errors).length === 0, errors,
    payload: { partner1, ...(two ? { partner2, partner2Full: partner2Full || null } : {}), partner1Full: partner1Full || null, weddingDate, venue: venue || null, address: address || null }
  };
}

/** One event's own details. The link (slug) is never edited: it is on printed QR codes. */
export function validateEventEdit(v, saved, today) {
  /** @type {Record<string, string>} */
  const errors = {};
  const name = text(v.name), date = text(v.date), hashtag = text(v.hashtag), welcome = text(v.welcome);
  const time = text(v.time), location = text(v.location);
  if (!name) errors.name = t("Isi nama majlis, cth. Majlis Resepsi."); else limit(errors, "name", name, 80);
  checkDate(errors, "date", date, saved?.date, today, { required: false });
  if (hashtag && !HASHTAG.test(hashtag)) errors.hashtag = t("Guna huruf, nombor dan garis bawah sahaja (2 hingga 30 aksara).");
  limit(errors, "welcome", welcome, 280);
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) errors.time = t("Pilih masa yang sah.");
  limit(errors, "location", location, 120);
  return {
    ok: Object.keys(errors).length === 0, errors,
    payload: { name, date: date || null, hashtag: hashtag ? `#${hashtag.replace(/^#/, "")}` : null },
    settings: { welcome, time, location, welcomeScreen: Boolean(v.welcomeScreen) }
  };
}

const MESSAGES = { invalid_input: "Sila semak semula maklumat yang diisi.", not_found: "Majlis itu tidak dijumpai.", unauthorized: "Sesi anda telah tamat. Sila log masuk semula.", rate_limited: "Terlalu banyak percubaan. Cuba lagi sebentar." };
export const editError = (err) => t(MESSAGES[err?.code] || "Tidak dapat menyimpan. Semak sambungan dan cuba lagi.");
