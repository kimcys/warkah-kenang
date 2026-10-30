// The guest's consent to show their memory. It is asked once per visit as a tick on the first post, and as a line under "Hantar" on
// later ones. Each send carries the time and the wording version ("2026-10:tick" or "2026-10:line"), so there is a record of what was
// shown. Change CONSENT_VERSION whenever the wording changes: every guest is then asked with a tick again.

export const CONSENT_VERSION = "2026-10";
export const consentKey = (slug) => `kenang-consent-${slug}`;

/** True when this guest has not ticked yet in this visit (or ticked an older wording). */
export function needsTick(storage, slug) {
  try { return storage?.getItem(consentKey(slug)) !== CONSENT_VERSION; } catch { return true; }
}

export function rememberTick(storage, slug) {
  try { storage?.setItem(consentKey(slug), CONSENT_VERSION); } catch { /* private mode: they will be asked again, which is safe */ }
}

/** What is sent with a memory: the wording version and the time, for the tick or for the line under Hantar. */
export function consentRecord(kind, now = Date.now()) {
  return { version: `${CONSENT_VERSION}:${kind === "tick" ? "tick" : "line"}`, at: now };
}
