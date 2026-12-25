import { displayNames, kindOf } from "../../../shared/event-kinds";
import { PACKAGES, isPackageId, memoryCapFor } from "../../../shared/packages";
import { coverUrl, frameOverlayUrl } from "./cover";
import { effectiveFrames } from "../../../shared/frames";
import { DEFAULT_THEME } from "../../../shared/themes";
import { REMOVAL_DAYS, UPLOAD_WINDOW, accessExpiresAt, dateLabel, myDate, uploadWindow } from "../../../shared/access";
import { DEFAULT_SETTINGS, type EntitlementRow, type EventRow, type WeddingRow } from "./rows";

/** A stored theme may be incomplete (an old row, a hand-made one): fill the gaps from the default so the guest page is never colourless. */
const themeOf = (json: string) => ({ ...DEFAULT_THEME, ...parse<Record<string, unknown>>(json, {}) });

const parse = <T>(s: string, fallback: T): T => {
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
};

export const entitlementView = (e: EntitlementRow | null) =>
  e && {
    package: e.package,
    label: isPackageId(e.package) ? PACKAGES[e.package].label : e.package,
    eventSlots: e.event_slots,
    photoCap: e.photo_cap,
    memoryCap: memoryCapFor(e.package),
    videoMaxSeconds: e.video_max_s,
    voiceMaxSeconds: e.voice_max_s,
    framesCap: e.frames_cap,
    accessDays: e.access_days,
    flags: parse(e.flags_json, {})
  };

/**
 * When one event's wall locks: accessDays after THAT event's own date (Malaysia time). Every event has its own window, so
 * a wedding with two events months apart gets two separate windows instead of one shared one. An event with no date of its
 * own falls back to the wedding date, then to the day it was created.
 */
export const eventDate = (e: EventRow, w: WeddingRow): string | null => (e.starts_at ? myDate(e.starts_at) : w.wedding_date) || null;

export function eventExpiresAt(e: EventRow, w: WeddingRow, accessDays: number): number {
  const date = e.starts_at ? myDate(e.starts_at) : w.wedding_date;
  return date ? accessExpiresAt(date, accessDays) : e.created_at + accessDays * 86_400_000;
}

/** When one event's data is removed: REMOVAL_DAYS after its own date, the same for every package (shared/access.ts). Always after the lock. */
export const eventRemovesAt = (e: EventRow, w: WeddingRow): number => eventExpiresAt(e, w, REMOVAL_DAYS);

export const eventView = (e: EventRow, w: WeddingRow, ent: EntitlementRow | null) => ({
  id: e.id,
  weddingId: e.wedding_id,
  slug: e.slug,
  name: e.name,
  date: e.starts_at ? myDate(e.starts_at) : null,
  hashtag: e.hashtag,
  eventCode: e.event_code,
  coverUrl: coverUrl(e),
  frameOverlayUrl: frameOverlayUrl(e),
  acceptingUploads: e.accepting_uploads === 1,
  settings: { ...DEFAULT_SETTINGS, ...parse<Record<string, unknown>>(e.settings_json, {}) },
  accessDays: ent?.access_days ?? null,
  expiresAt: ent ? eventExpiresAt(e, w, ent.access_days) : null,
  // the wall locks at expiresAt; the couple can download until removesAt, then everything is deleted and `removed` is set
  removesAt: eventRemovesAt(e, w),
  removed: e.removed_at != null,
  createdAt: e.created_at
});

export const weddingView = (w: WeddingRow, entitlement: EntitlementRow | null, events?: EventRow[]) => ({
  id: w.id,
  slug: w.slug,
  partner1: w.partner1,
  partner2: w.partner2,
  kind: kindOf(w.kind),
  names: displayNames(w.partner1, w.partner2),
  partner1Full: w.partner1_full,
  partner2Full: w.partner2_full,
  weddingDate: w.wedding_date,
  venue: w.venue,
  address: w.address,
  theme: themeOf(w.theme_json),
  createdAt: w.created_at,
  entitlement: entitlementView(entitlement),
  ...(events ? { events: events.map((e) => eventView(e, w, entitlement)) } : {})
});

export interface QuizItem { q: string; options: string[]; answer: number; note?: string }
/** The couple's quiz as stored, keeping only well-formed questions. */
export const quizItems = (raw: unknown): QuizItem[] =>
  (Array.isArray(raw) ? raw : []).filter((x): x is QuizItem => !!x && typeof x.q === "string" && Array.isArray(x.options) && Number.isInteger(x.answer));
/** What a guest sees of the quiz before answering: each question and its choices, never which one is right. */
export const guestQuiz = (raw: unknown) => quizItems(raw).map((x) => ({ q: x.q, options: x.options }));

const FEATURE_DEFAULTS = { filters: true, stickers: true, nameOnPhoto: true, reactions: true, prompts: true, share: true, slideshow: true };

/**
 * What a guest's phone needs, in the shape src/lib/events.js already expects (events/*.json).
 * Never includes owner ids, emails or order data, nor the quiz's answers: a guest's phone gets the questions and the choices, and
 * learns whether a choice was right (with the couple's note) only after picking it (POST /api/e/:slug/quiz/:i/answer).
 */
export function publicConfig(e: EventRow, w: WeddingRow, ent: EntitlementRow, now: number) {
  const date = e.starts_at ? myDate(e.starts_at) : w.wedding_date;
  const expiresAt = eventExpiresAt(e, w, ent.access_days);
  const uploads = uploadWindow(date || null, now);
  const settings = { ...DEFAULT_SETTINGS, ...parse<Record<string, unknown>>(e.settings_json, {}) };
  const flags = parse<Record<string, boolean>>(ent.flags_json, {});
  return {
    slug: e.slug,
    name: e.name,
    couple: { first: w.partner1, second: w.partner2, firstFull: w.partner1_full ?? w.partner1, secondFull: w.partner2_full ?? w.partner2 },
    // What is being celebrated (shared/event-kinds.ts) and the names as one line: "Aiman & Alyana", or one name for any other kind.
    kind: kindOf(w.kind),
    names: displayNames(w.partner1, w.partner2),
    date,
    dateLabel: date ? dateLabel(date) : "", // the app prints this directly
    venue: (settings.location as string) || w.venue, // the event's own place if the couple set one
    time: (settings.time as string) || null,
    welcomeScreen: settings.welcomeScreen === true,
    package: ent.package,
    accessDays: ent.access_days,
    expiresAt,
    removesAt: eventRemovesAt(e, w), // the couple's dashboard says when everything is deleted
    uploadsOpen: e.accepting_uploads === 1 && now <= expiresAt && (uploads.phase === "early" || uploads.phase === "open"),
    // Why uploads are closed or limited, for the guest screens: "not_yet" | "early" | "open" | "ended", the dates (DD.MM.YYYY), and the early ceiling.
    uploadsPhase: uploads.phase,
    uploadsOpensOn: uploads.opensAt === null ? null : dateLabel(myDate(uploads.opensAt)),
    uploadsClosesOn: uploads.closesAt === null ? null : dateLabel(myDate(uploads.closesAt)),
    uploadsEarlyCap: UPLOAD_WINDOW.earlyCap,
    theme: themeOf(w.theme_json),
    frames: ["polaroid", "strip-cream", "strip-sage", "themed"], // the older field, ignored by the app; see frameIds
    // "custom" is the couple's own overlay: only offered while they have one uploaded
    frameIds: effectiveFrames(((settings as Record<string, unknown>).frames as string[] | undefined)?.filter((f) => f !== "custom" || e.frame_key), ent.frames_cap),
    framesCap: ent.frames_cap,
    voiceMaxSeconds: ent.voice_max_s,
    videoMaxSeconds: ent.video_max_s,
    photoCap: ent.photo_cap,
    memoryCap: memoryCapFor(ent.package),
    hashtag: e.hashtag,
    eventCode: e.event_code,
    coverUrl: coverUrl(e),
    frameOverlayUrl: frameOverlayUrl(e),
    thanks: settings.thanks ?? "",
    welcome: settings.welcome ?? "",
    wall: (settings as Record<string, unknown>).wall ?? null, // the app fills in defaults (src/lib/wall.js)
    prompts: settings.prompts,
    quiz: guestQuiz(settings.quiz),
    autoApprove: settings.autoApprove,
    features: { ...FEATURE_DEFAULTS, zip: !!flags.zip, strip3: !!flags.strip3, video: !!flags.video, reel: !!flags.reel, boomerang: !!flags.boomerang }
  };
}
