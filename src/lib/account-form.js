// Validation and wording for the couple's create-wedding screen (src/screens/account.js). Pure functions, so they are tested
// without a browser. The server is the authority (api/src/lib/validate.ts); these checks give quick feedback and clear messages.
import { kindInfo, kindOf } from "../../shared/event-kinds.ts";
import { displayNames } from "./names.js";
import { t } from "./i18n.js";

/** Today's date in Malaysia time as YYYY-MM-DD. */
export const todayMyt = (now = Date.now()) => new Date(now + 8 * 3_600_000).toISOString().slice(0, 10);

const text = (v) => String(v ?? "").trim();
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
const SLUG = /^[a-z0-9][a-z0-9-]{1,40}$/;

function required(errors, key, value, max, empty) {
  if (!value) errors[key] = empty;
  else if (value.length > max) errors[key] = t("Terlalu panjang (maksimum {max} aksara).", { max });
}
function optional(errors, key, value, max) {
  if (value.length > max) errors[key] = t("Terlalu panjang (maksimum {max} aksara).", { max });
}

function checkDate(errors, key, value, today, { requiredDate }) {
  if (!value) { if (requiredDate) errors[key] = t("Pilih tarikh majlis."); return; }
  if (!isDate(value)) errors[key] = t("Pilih tarikh yang sah.");
  else if (value < today) errors[key] = t("Tarikh itu sudah lepas.");
}

function checkSlug(errors, key, value) {
  if (!value) return;
  if (!SLUG.test(value)) errors[key] = t("Guna huruf kecil, nombor dan sengkang sahaja (2 hingga 41 aksara).");
}

/** An event's own fields. The date is optional for the first event (it defaults to the wedding date). */
export function validateNewEvent(v, today, { requiredDate = false } = {}) {
  /** @type {Record<string, string>} */
  const errors = {};
  const name = text(v.name);
  const date = text(v.date);
  const slug = text(v.slug).toLowerCase();
  required(errors, "name", name, 80, t("Isi nama majlis, cth. Majlis Resepsi."));
  checkDate(errors, "date", date, today, { requiredDate });
  checkSlug(errors, "slug", slug);
  const payload = { name, ...(date ? { date } : {}), ...(slug ? { slug } : {}) };
  return { ok: Object.keys(errors).length === 0, errors, payload };
}

/** The wedding and its first event, from one form. Error keys match the form's fields. */
export function validateNewWedding(v, today) {
  /** @type {Record<string, string>} */
  const errors = {};
  // What is being celebrated: a wedding needs two names, any other kind one (a person, a family or a company).
  const kind = kindOf(v.kind);
  const two = kindInfo(kind).twoNames;
  const partner1 = text(v.partner1);
  const partner2 = two ? text(v.partner2) : "";
  const partner1Full = text(v.partner1Full);
  const partner2Full = text(v.partner2Full);
  const weddingDate = text(v.weddingDate);
  const venue = text(v.venue);
  required(errors, "partner1", partner1, 60, two ? t("Isi panggilan pengantin.") : t("Isi nama untuk majlis ini."));
  if (two) required(errors, "partner2", partner2, 60, t("Isi panggilan pengantin."));
  optional(errors, "partner1Full", partner1Full, 100);
  if (two) optional(errors, "partner2Full", partner2Full, 100);
  optional(errors, "venue", venue, 120);
  checkDate(errors, "weddingDate", weddingDate, today, { requiredDate: true });

  const event = validateNewEvent({ name: v.eventName, slug: v.slug }, today);
  if (event.errors.name) errors.eventName = event.errors.name;
  if (event.errors.slug) errors.slug = event.errors.slug;

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    payload: {
      wedding: {
        kind, partner1, ...(two ? { partner2 } : {}), weddingDate,
        ...(partner1Full ? { partner1Full } : {}),
        ...(two && partner2Full ? { partner2Full } : {}),
        ...(venue ? { venue } : {})
      },
      event: { name: event.payload.name, ...(event.payload.slug ? { slug: event.payload.slug } : {}) }
    }
  };
}

const MESSAGES = {
  wedding_limit: "Anda sudah mencapai had majlis untuk akaun ini.",
  event_limit: "Pakej ini sudah mencapai had bilangan majlis.",
  slug_taken: "Alamat itu sudah digunakan. Cuba alamat lain.",
  invalid_slug: "Alamat itu tidak sah atau dikhaskan. Guna huruf kecil, nombor dan sengkang, dan cuba yang lain.",
  invalid_input: "Sila semak semula maklumat yang diisi.",
  rate_limited: "Terlalu banyak percubaan. Cuba lagi sebentar.",
  unauthorized: "Sesi anda telah tamat. Sila log masuk semula."
};

export const errorMessage = (err) => t(MESSAGES[err?.code] || "Tidak dapat menyimpan. Semak sambungan dan cuba lagi.");
/** The session ended or was never there: send the couple back to sign in. */
export const isSignedOut = (err) => err?.status === 401;

const dmy = (iso) => (iso ? iso.split("-").reverse().join(".") : "");
const dmyFromMs = (ms) => dmy(new Date(ms + 8 * 3_600_000).toISOString().slice(0, 10));

/** What the couple can do with this package, in words, from the entitlement the API returned. */
export function planLines(ent) {
  if (!ent) return [];
  const lines = [ent.memoryCap != null ? t("Sehingga {n} kiriman keseluruhan", { n: ent.memoryCap }) : ent.photoCap == null ? t("Gambar tanpa had") : t("Sehingga {n} gambar", { n: ent.photoCap })];
  if (ent.voiceMaxSeconds > 0) lines.push(t("Nota suara sehingga {n} saat", { n: ent.voiceMaxSeconds }));
  if (ent.videoMaxSeconds > 0) lines.push(t("Video sehingga {n} saat", { n: ent.videoMaxSeconds }));
  lines.push(t("Dinding aktif {n} hari selepas majlis", { n: ent.accessDays }));
  return lines;
}

/** Everything the "your event is ready" view shows. */
export function readySummary(wedding, event, origin) {
  return {
    names: `${displayNames(wedding.partner1, wedding.partner2)}`,
    path: `/${event.slug}`,
    url: `${origin}/${event.slug}`,
    code: event.eventCode || "",
    hashtag: event.hashtag || "",
    dateLabel: dmy(event.date || wedding.weddingDate || ""),
    activeUntil: event.expiresAt ? dmyFromMs(event.expiresAt) : "",
    plan: planLines(wedding.entitlement)
  };
}

/**
 * Where an event stands, for the list of weddings: "Aktif" with the days left, "Tamat dalam n hari" in the last week, or "Tamat" once
 * the wall's window has closed. `kind` is for the colour, `label` for the words (so the status never rests on colour alone).
 */
export function eventStatus(event, now = Date.now()) {
  if (event?.removed) return { kind: "ended", label: t("Dipadam") }; // 60 days after the event: the data is gone, the record stays
  if (!event?.expiresAt) return { kind: "active", label: t("Aktif") };
  const left = event.expiresAt - now;
  if (left <= 0) return { kind: "ended", label: t("Tamat") };
  const days = Math.ceil(left / 86_400_000);
  return days <= 7 ? { kind: "ending", days, label: t("Tamat dalam {n} hari", { n: days }) } : { kind: "active", days, label: t("Aktif · {n} hari lagi", { n: days }) };
}

/** A package that has been asked for but not yet activated (kept on this phone until it shows up on the wedding). */
const RANK = { preview: 0, foto: 1 };
export const pendingKey = (weddingId) => `kenang-pending-${weddingId}`;
export function pendingActivation(storage, weddingId, current) {
  try {
    const raw = JSON.parse(storage?.getItem(pendingKey(weddingId)) || "null");
    if (!raw?.package) return null;
    if ((RANK[current] ?? 0) >= (RANK[raw.package] ?? 9)) { storage.removeItem(pendingKey(weddingId)); return null; } // it has been activated
    return raw;
  } catch { return null; }
}
export function rememberPending(storage, weddingId, pkg, now = Date.now()) {
  try { storage?.setItem(pendingKey(weddingId), JSON.stringify({ package: pkg, at: now })); } catch { /* private mode: the note just will not show */ }
}
export function dismissPending(storage, weddingId) { try { storage?.removeItem(pendingKey(weddingId)); } catch { /* nothing to do */ } }

/** How many weddings one account can have. The server enforces it (api/src/routes/weddings.ts); this lets the page say so before the couple tries. */
export const WEDDING_LIMIT = 3;
