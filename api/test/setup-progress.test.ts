import { describe, expect, it } from "vitest";
import { detailsFingerprint, readSetup, recordSetupTest, saveSetup, setupEvent, setupKey, setupLinks, setupStatus, testFingerprint, tvFingerprint } from "../../src/lib/setup-progress.js";

const event = { slug: "test-event", name: "Resepsi", date: "2027-03-10", venue: "Dewan", couple: { first: "Aiman", second: "Alyana" } };
const memory = { id: "actual-upload", type: "photo", message: "A real caption", source: "guest", status: "pending" };
const storage = () => { const data = new Map<string, string>(); return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) }; };

describe("honest event setup completion", () => {
  it("never treats page visits, a download request, or seeded samples as completed tests", () => {
    const progress = { qrOpenedAt: 1, qrAttemptFor: detailsFingerprint(event), tvOpenedAt: 1, testId: "sample" };
    const result = setupStatus(event, { autoApprove: "all" }, progress, [{ ...memory, id: "sample", sample: true }]);
    expect(result.done).toBe(0);
    expect(result.total).toBe(4);
    expect(result.steps.test).toBe(false);
    expect(result.steps.qr).toBe(false);
    expect(result.steps.tv).toBe(false);
  });

  it("requires populated saved details and an acknowledgement, and invalidates changed details", () => {
    const progress = { detailsFor: detailsFingerprint(event) };
    expect(setupStatus(event, {}, progress).steps.details).toBe(true);
    expect(setupStatus({ ...event, venue: "Another hall" }, {}, progress).steps.details).toBe(false);
    for (const date of ["", "2027-02-30", "2027-99-10", "not-a-date"]) {
      const invalid = { ...event, date };
      expect(setupStatus(invalid, {}, { detailsFor: detailsFingerprint(invalid) }).steps.details).toBe(false);
    }
    const noVenue = { ...event, venue: "" };
    expect(setupStatus(noVenue, {}, { detailsFor: detailsFingerprint(noVenue) }).steps.details).toBe(true); // venue remains optional
    expect(setupStatus({ ...event, name: "" }, {}, progress).steps.details).toBe(false);
  });

  it("requires explicit review of the actual approval choice without changing it", () => {
    const settings = { autoApprove: "text", thanks: "Keep this" };
    expect(setupStatus(event, settings, {}).steps.approval).toBe(false);
    expect(setupStatus(event, settings, { approvalFor: "text" }).steps.approval).toBe(true);
    expect(setupStatus(event, { autoApprove: "all" }, { approvalFor: "text" }).steps.approval).toBe(false);
    expect(settings).toEqual({ autoApprove: "text", thanks: "Keep this" });
  });

  it("requires an actual retained photo/strip with caption, opened and acknowledged by the couple", () => {
    const progress = { testId: memory.id, testViewedFor: testFingerprint(memory), testReviewedFor: testFingerprint(memory) };
    expect(setupStatus(event, {}, progress, [memory]).steps.test).toBe(true);
    expect(setupStatus(event, {}, progress, [{ ...memory, type: "strip" }]).steps.test).toBe(true);
    expect(setupStatus(event, {}, progress, null).steps.test).toBe(false);
    expect(setupStatus(event, {}, progress, []).steps.test).toBe(false);
    expect(setupStatus(event, {}, { ...progress, testViewedFor: null }, [memory]).steps.test).toBe(false);
    for (const changed of [{ sample: true }, { private: true }, { source: "couple" }, { type: "message" }, { message: "" }, { message: "Edited caption" }]) {
      expect(setupStatus(event, {}, progress, [{ ...memory, ...changed }]).steps.test).toBe(false);
    }
    const sample = { ...memory, id: "demo-sample-cake-v1" };
    expect(setupStatus(event, {}, { testId: sample.id, testViewedFor: testFingerprint(sample), testReviewedFor: testFingerprint(sample) }, [sample]).steps.test).toBe(false);
  });

  it("separates requested export, saved file, and physically tested QR for the current details", () => {
    const signature = detailsFingerprint(event);
    const progress = { qrAttemptFor: signature, qrSavedFor: signature, qrScannedFor: signature };
    expect(setupStatus(event, {}, progress).steps.qr).toBe(true);
    expect(setupStatus(event, {}, { ...progress, qrSavedFor: null }).steps.qr).toBe(false);
    expect(setupStatus(event, {}, { ...progress, qrScannedFor: null }).steps.qr).toBe(false);
    expect(setupStatus({ ...event, date: "2027-03-11" }, {}, progress).steps.qr).toBe(false);
  });

  it("keeps TV optional, and requires playback plus acknowledgement when chosen", () => {
    expect(setupStatus(event, {}, {}).total).toBe(4);
    expect(setupStatus(event, {}, { tvUse: false }).total).toBe(4);
    const progress = { tvUse: true, tvOpenedAt: 1, tvStartedFor: tvFingerprint(event), tvReviewedFor: tvFingerprint(event) };
    expect(setupStatus(event, {}, progress).total).toBe(5);
    expect(setupStatus(event, {}, progress).steps.tv).toBe(true);
    expect(setupStatus(event, {}, { ...progress, tvStartedFor: null }).steps.tv).toBe(false);
    expect(setupStatus(event, { wall: { seconds: 15 } }, progress).steps.tv).toBe(false);
  });
});

describe("device-local setup progress", () => {
  it("persists per event, keeps other settings intact, and survives another read", () => {
    const s = storage(); s.setItem("kenang-settings-test-event", JSON.stringify({ autoApprove: "off" }));
    expect(saveSetup(s, "test-event", { approvalFor: "off" })).toBe(true);
    expect(saveSetup(s, "other-event", { qrOpenedAt: 1 })).toBe(true);
    expect(readSetup(s, "test-event")).toEqual({ approvalFor: "off" });
    expect(readSetup(s, "other-event")).toEqual({ qrOpenedAt: 1 });
    expect(JSON.parse(s.getItem("kenang-settings-test-event")!)).toEqual({ autoApprove: "off" });
  });

  it("fails honestly with blocked storage and never writes an invalid event key", () => {
    const s = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("full"); } };
    expect(readSetup(s, "test-event")).toEqual({});
    expect(saveSetup(s, "test-event", {})).toBe(false);
    expect(saveSetup(null, "test-event", {})).toBe(false);
    expect(saveSetup(storage(), "../other", {})).toBe(false);
    const bad = storage(); bad.setItem(setupKey("test-event"), "[]"); expect(readSetup(bad, "test-event")).toEqual({});
  });

  it("records only confirmed photo/strip receipts from the explicit test flow", () => {
    const s = storage();
    expect(recordSetupTest(s, event.slug, null, memory)).toBe(false);
    expect(recordSetupTest(s, event.slug, { id: "demo-sample-cake-v1" }, memory)).toBe(false);
    expect(recordSetupTest(s, event.slug, { id: "received" }, { ...memory, sample: true })).toBe(false);
    expect(recordSetupTest(s, event.slug, { id: "received" }, { type: "voice" })).toBe(false);
    expect(recordSetupTest(s, event.slug, { id: memory.id, status: "pending" }, memory)).toBe(true);
    expect(readSetup(s, event.slug)).toMatchObject({ testId: memory.id, testViewedFor: null, testReviewedFor: null });
  });

  it("keeps each action on the selected event and normalizes creation data without mutations", () => {
    const a = setupLinks("akad"), b = setupLinks("resepsi");
    expect(a.create).toBe("/akad/create?setup-test=1");
    expect(b.approval).toBe("/resepsi/admin?tab=tetapan#approval-settings");
    expect(b.review("memory/one")).toBe("/resepsi/admin?tab=semakan&memory=memory%2Fone");
    expect(b.qr).toBe("/resepsi/standee?setup=1");
    const wedding = { id: "w", partner1: "A", partner2: "B", weddingDate: "2027-03-10", venue: "Hall" };
    const created = { slug: "resepsi", name: "Reception", date: null, settings: { autoApprove: "off", location: "Event hall" } };
    expect(setupEvent(wedding, created)).toMatchObject({ slug: "resepsi", date: wedding.weddingDate, venue: "Event hall", weddingId: "w", autoApprove: "off" });
    expect(created.date).toBeNull(); expect(wedding.venue).toBe("Hall");
  });
});
