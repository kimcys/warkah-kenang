import { describe, expect, it } from "vitest";
import { grantError } from "../../src/lib/billing-view.js";
import { setLang } from "../../src/lib/i18n.js";
import { activationSnapshot, upgradeAvailable, studioPayload, studioState, STUDIO_PACKAGES } from "../../src/lib/staff-model.js";
import { THEME_PRESETS } from "../../shared/themes";
import EN from "../../src/lib/i18n-en.js";
import staff from "../../src/screens/staff.js?raw";
import studio from "../../src/screens/studio.js?raw";
import shell from "../../src/lib/staff-shell.js?raw";
const offer = { package: "foto", label: "Warkah Premium", amountSen: 7900, accessDays: 14 };
const wedding = { id: "owned", names: "Mei & Faris", offers: [offer] };
const original = { slug: "legacy-stable", config: { couple: { first: "A", firstFull: "Alpha", second: "B", secondFull: "Beta" }, package: "foto", date: "2027-01-15", accessDays: 23, frames: ["none", "polaroid", "strip-white"], features: { video: false }, acceptingUploads: false, frameOverlayUrl: "/old.png", theme: { ...THEME_PRESETS["royal-gold"], name: "old-private-palette", decoration: "songket", layout: "full" }, settingsExtra: { retained: true } } };
const model = () => ({ slug: "new-link", first: " A ", firstFull: " Alpha ", second: "B", secondFull: "Beta", date: "2027-01-15", package: "foto", days: 23, theme: original.config.theme, hashtag: "#Legacy", code: "abc123", prompts: "One\nTwo", owners: "OWNER@example.test", approval: "text" });
describe("staff activation snapshots", () => {
 it("uses offers only for availability", () => { expect(upgradeAvailable(wedding)).toBe(true); expect(upgradeAvailable({ offers: [], active: true })).toBe(false); });
 it("keeps actual amount/note immutable while retaining blank default and zero", () => {
  const draft = { amount: "RM70.50", note: " bank ref " }, snapshot = activationSnapshot(wedding, offer, draft); draft.amount = "149";
  expect(snapshot.payload).toEqual({ package: "foto", amountSen: 7050, note: "bank ref" }); expect(snapshot.different).toBe(true); expect(Object.isFrozen(snapshot.payload)).toBe(true);
  expect(activationSnapshot(wedding, offer, { amount: "", note: "" }).payload).toEqual({ package: "foto" });
  expect(activationSnapshot(wedding, offer, { amount: "0", note: "" }).received).toBe(0);
 });
 it("rejects stale offers, oversized amounts and notes", () => {
  expect(() => activationSnapshot({ ...wedding, offers: [] }, offer)).toThrow("offer_changed");
  for (const amount of ["-1", "bad", "100000.01"]) expect(() => activationSnapshot(wedding, offer, { amount, note: "" })).toThrow("amount");
  expect(() => activationSnapshot(wedding, offer, { amount: "70", note: "x".repeat(201) })).toThrow("note");
 });
});
describe("legacy Studio serialization", () => {
 it("keeps existing IDs, frames, switches, theme metadata and unrelated configuration", () => {
  const payload = studioPayload(model(), original);
  expect(payload.slug).toBe(original.slug); expect(payload.config).toMatchObject({ accessDays: 23, package: "foto", frames: original.config.frames, features: { video: false }, acceptingUploads: false, frameOverlayUrl: "/old.png", settingsExtra: { retained: true }, theme: original.config.theme });
  expect(payload.autoApprove).toBe("text"); expect(payload.codes).toEqual(["abc123", "legacy"]); expect(payload.config.eventCode).toBe("ABC123"); expect(payload.owners).toEqual(["owner@example.test"]);
  expect(original.config.package).toBe("foto"); expect(original.config.accessDays).toBe(23);
 });
 it("requires full names, owners, loaded canonical approval and whole access days", () => {
  for (const patch of [{ firstFull: "" }, { owners: "" }, { approval: "" }, { days: 0 }, { days: 91 }, { days: 1.5 }]) expect(() => studioPayload({ ...model(), ...patch }, original)).toThrow();
 });
 it("retains legacy link rules without introducing Firebase free products or renames", () => {
  expect(STUDIO_PACKAGES).toEqual(["foto"]);
  expect(() => studioPayload({ ...model(), slug: "admin" }, null)).toThrow("slug");
  expect(() => studioPayload({ ...model(), slug: "a".repeat(41) }, null)).toThrow("slug");
  expect(studioPayload({ ...model(), slug: " New-Event " }, null).slug).toBe("new-event");
  expect(() => studioPayload({ ...model(), package: "preview" }, null)).toThrow("package");
  expect(studioPayload({ ...model(), package: "preview" }, { ...original, config: { ...original.config, package: "preview" } }).config.package).toBe("preview");
 });
 it("calculates access from the saved event date and reports unknown dates honestly", () => {
  expect(studioPayload(model(), original).config.expiresAt).toBe(Date.parse("2027-01-15T23:59:59+08:00") + 23 * 86400000);
  expect(studioState(null)).toBe("unconfigured"); expect(studioState({ date: "not-a-date" })).toBe("unknown");
  expect(studioState({ date: "2027-01-15", accessDays: 14 }, Date.parse("2027-01-01"))).toBe("soon");
  expect(studioState({ date: "2027-01-15", accessDays: 14 }, Date.parse("2027-02-20"))).toBe("done");
 });
});
it("has English copy for literal staff/Studio/shell messages", () => {
 const missing = [...`${staff}\n${studio}\n${shell}`.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)].map(m => m[1]).filter(k => k.length > 1 && !(k in EN)); expect(missing).toEqual([]);
});

it("translates grant failures when rendered after a language change", () => {
 setLang("en"); expect(grantError({ code: "not_an_upgrade" })).toContain("already"); setLang("ms"); expect(grantError({ code: "not_an_upgrade" })).toContain("sudah");
});
