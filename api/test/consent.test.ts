import { describe, expect, it } from "vitest";
import { CONSENT_VERSION, consentRecord, needsTick, rememberTick } from "../../src/lib/consent.js";

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe("consent", () => {
  it("asks for a tick on the first post of a visit, then not again for that event", () => {
    const s = store();
    expect(needsTick(s, "a")).toBe(true);
    rememberTick(s, "a");
    expect(needsTick(s, "a")).toBe(false);
    expect(needsTick(s, "b")).toBe(true); // another event is a new question
  });
  it("asks again when the wording version changes", () => {
    const s = store();
    s.setItem("kenang-consent-a", "2025-01");
    expect(CONSENT_VERSION).not.toBe("2025-01");
    expect(needsTick(s, "a")).toBe(true);
  });
  it("asks (safely) when storage is unavailable", () => {
    expect(needsTick({ getItem() { throw new Error("blocked"); } }, "a")).toBe(true);
    expect(() => rememberTick({ setItem() { throw new Error("blocked"); } }, "a")).not.toThrow();
  });
  it("records the wording version and time, for a tick or a line", () => {
    expect(consentRecord("tick", 1000)).toEqual({ version: `${CONSENT_VERSION}:tick`, at: 1000 });
    expect(consentRecord("line", 2000)).toEqual({ version: `${CONSENT_VERSION}:line`, at: 2000 });
  });
});
