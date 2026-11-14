import { parseRinggit } from "./billing-view.js";
import { PACKAGE_INFO, studioPackageAllowed } from "./packages.js";
import { expiresAt } from "./expiry.js";
import { PACKAGES } from "../../shared/packages.ts";

export const STUDIO_RESERVED = ["join", "studio", "demo", "admin", "create", "wall"];
export const STUDIO_PACKAGES = Object.keys(PACKAGE_INFO).filter(id=>PACKAGES[id].availableForSale);
export const studioCodeKey = s => String(s || "").trim().replace(/^#/, "").toLowerCase();
export const upgradeAvailable = wedding => (wedding?.offers || []).length > 0;

/** Immutable confirmation payload; blank amount retains the server offer default. */
export function activationSnapshot(wedding, offer, { amount = "", note = "" } = {}) {
  if(!PACKAGES[offer.package]?.availableForSale || offer.package==="preview")throw new Error("offer_changed");
  if (!(wedding.offers || []).some(o => o.package === offer.package && o.amountSen === offer.amountSen)) throw new Error("offer_changed");
  const parsed = parseRinggit(amount), received = parsed ?? offer.amountSen;
  if (!Number.isInteger(received) || received < 0 || received > 10_000_000) throw new Error("amount");
  const trimmed = note.trim(); if (trimmed.length > 200) throw new Error("note");
  return Object.freeze({ weddingId: wedding.id, names: wedding.names, label: offer.label, received, quoted: offer.amountSen,
    different: received !== offer.amountSen, accessDays: offer.accessDays,
    payload: Object.freeze({ package: offer.package, ...(parsed === null ? {} : { amountSen: parsed }), ...(trimmed ? { note: trimmed } : {}) }) });
}

/** Legacy validation and serialization, with untouched settings retained. No slug/code migration. */
export function studioPayload(model, existing) {
  const slug = existing ? existing.slug : model.slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug) || (!existing && (slug.length > 40 || STUDIO_RESERVED.includes(slug)))) throw new Error("slug");
  if (![model.first, model.firstFull, model.second, model.secondFull].every(v => String(v || "").trim())) throw new Error("names");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(model.date) || !Number.isFinite(Date.parse(`${model.date}T12:00:00+08:00`))) throw new Error("date");
  const owners = [...new Set(model.owners.split(/[\s,;]+/).map(s => s.trim().toLowerCase()).filter(Boolean))];
  if (!owners.length || !owners.every(email => /^\S+@\S+\.\S+$/.test(email))) throw new Error("owners");
  const days = Number(model.days);
  if (!Number.isInteger(days) || days < 1 || days > 90) throw new Error("days");
  if (!studioPackageAllowed(model.package,existing?.config?.package)) throw new Error("package");
  if (!["off", "text", "all"].includes(model.approval)) throw new Error("approval");
  const old = existing?.config || {};
  const config = { ...old, couple: { ...old.couple, first: model.first.trim(), firstFull: model.firstFull.trim(), second: model.second.trim(), secondFull: model.secondFull.trim() },
    date: model.date, dateLabel: model.date.split("-").reverse().join("."), package: model.package, accessDays: days,
    theme: { layout: "framed", ...old.theme, ...model.theme }, frames: old.frames ?? ["polaroid", "themed", "strip-cream", "strip-maroon", "none"],
    hashtag: model.hashtag.trim(), eventCode: model.code.trim().toUpperCase(), prompts: model.prompts.split("\n").map(s => s.trim()).filter(Boolean),
    voiceMaxSeconds: old.voiceMaxSeconds ?? 60, videoMaxSeconds: old.videoMaxSeconds ?? 15, features: old.features || {} };
  config.expiresAt = expiresAt(config);
  return { slug, config, owners, codes: [...new Set([studioCodeKey(config.eventCode), studioCodeKey(config.hashtag)].filter(Boolean))], autoApprove: model.approval };
}

export function studioState(config, now = Date.now()) {
  if (!config) return "unconfigured";
  const end = config.permanent ? null : Number.isFinite(config.expiresAt) ? config.expiresAt : expiresAt(config);
  if (end !== null && (!Number.isFinite(end) || !config.date)) return "unknown";
  if (end !== null && now > end) return "done";
  return Date.parse(`${config.date}T00:00:00+08:00`) > now ? "soon" : "active";
}
