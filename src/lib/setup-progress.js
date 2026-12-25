import { normalizeWall } from "./wall.js";

const PREFIX = "kenang-setup-v1-";
const validSlug = (slug) => typeof slug === "string" && /^[a-z0-9][a-z0-9-]{1,40}$/.test(slug);
export const setupKey = (slug) => `${PREFIX}${slug}`;
const text = (value) => String(value ?? "").trim();
export const browserSetupStorage = () => { try { return localStorage; } catch { return null; } };

export function readSetup(storage, slug) {
  if (!validSlug(slug)) return {};
  try {
    const value = JSON.parse(storage?.getItem(setupKey(slug)) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

/** Only checklist metadata is stored here; never event settings, files or backend permissions. */
export function saveSetup(storage, slug, patch) {
  if (!validSlug(slug) || !storage) return false;
  try { storage.setItem(setupKey(slug), JSON.stringify({ ...readSetup(storage, slug), ...patch })); return true; }
  catch { return false; }
}

export const detailsFingerprint = (event) => JSON.stringify([
  event.slug, text(event.couple?.first), text(event.couple?.second), text(event.name), text(event.date), text(event.venue)
]);
export const tvFingerprint = (event, settings = {}) => JSON.stringify([detailsFingerprint(event), normalizeWall(settings?.wall ?? event.wall)]);
export const testFingerprint = (memory) => JSON.stringify([memory?.id, text(memory?.message)]);

/** The create-event response uses wedding details separately; normalize without changing either object. */
export function setupEvent(wedding, event) {
  return { ...event, couple: { first: wedding.partner1, second: wedding.partner2 }, date: event.date || wedding.weddingDate,
    venue: event.settings?.location || wedding.venue, weddingId: wedding.id, autoApprove: event.settings?.autoApprove };
}

export function setupLinks(slug) {
  const root = `/${encodeURIComponent(slug)}`;
  // checklist: the setup checklist on the overview (src/screens/admin.js scrolls to it)
  return { checklist: `${root}/admin?tab=persediaan`, approval: `${root}/admin?tab=tetapan#approval-settings`,
    create: `${root}/create?setup-test=1`, qr: `${root}/standee?setup=1`, tv: `${root}/slideshow?setup=1`, guest: root,
    review: (id) => `${root}/admin?tab=semakan${id ? `&memory=${encodeURIComponent(id)}` : ""}` };
}

export function recordSetupTest(storage, slug, receipt, memory) {
  if (!receipt?.id || memory?.sample || String(receipt.id).startsWith("demo-sample-") || !["photo", "strip"].includes(memory?.type)) return false;
  return saveSetup(storage, slug, { testId: receipt.id, testViewedFor: null, testReviewedFor: null });
}

/**
 * null memories means not yet verified through the owner's normal store.
 * @param {any} event
 * @param {any} settings
 * @param {any} progress
 * @param {any[] | null} [memories]
 */
export function setupStatus(event, settings, progress, memories = null) {
  const details = detailsFingerprint(event);
  const mode = settings?.autoApprove ?? event.autoApprove;
  const date = text(event.date);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(`${date}T00:00:00Z`)) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
  const requiredDetails = Boolean(text(event.couple?.first) && text(event.couple?.second) && text(event.name) && validDate);
  const candidate = memories?.find((m) => m.id === progress.testId && !m.sample && !String(m.id).startsWith("demo-sample-") && m.source !== "couple" && !m.private && ["photo", "strip"].includes(m.type));
  const test = candidate && text(candidate.message) ? candidate : null;
  const testFor = test ? testFingerprint(test) : null;
  const steps = {
    details: requiredDetails && progress.detailsFor === details,
    approval: ["off", "text", "all"].includes(mode) && progress.approvalFor === mode,
    test: Boolean(testFor && progress.testViewedFor === testFor && progress.testReviewedFor === testFor),
    qr: progress.qrAttemptFor === details && progress.qrSavedFor === details && progress.qrScannedFor === details,
    tv: progress.tvUse === false || (progress.tvUse === true && progress.tvStartedFor === tvFingerprint(event, settings) && progress.tvReviewedFor === tvFingerprint(event, settings))
  };
  const required = ["details", "approval", "test", "qr", ...(progress.tvUse === true ? ["tv"] : [])];
  return { steps, done: required.filter((key) => steps[key]).length, total: required.length, requiredDetails, mode, test, testFor, candidate, memoriesVerified: memories !== null };
}
