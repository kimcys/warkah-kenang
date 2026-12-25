import { describe, expect, it } from "vitest";
import { isIos, isOwnerPath, recentlyDismissed } from "../../src/lib/pwa.js";

describe("the installable app", () => {
  it("is offered on the account and an event's owner pages, never to guests", () => {
    for (const path of ["/app", "/app/admin", "/resepsi/admin", "/resepsi/standee", "/resepsi/report"]) expect(isOwnerPath(path), path).toBe(true);
    for (const path of ["/", "/harga", "/resepsi", "/resepsi/create", "/resepsi/wall", "/resepsi/slideshow", "/demo/admin", "/join"]) expect(isOwnerPath(path), path).toBe(false);
  });
  it("tells an iPhone or iPad from a Mac", () => {
    expect(isIos({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)", maxTouchPoints: 5 })).toBe(true);
    expect(isIos({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X)", maxTouchPoints: 5 })).toBe(true);
    expect(isIos({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X)", maxTouchPoints: 0 })).toBe(false);
  });
  it("stays closed for 30 days", () => {
    const now = 1_800_000_000_000, day = 86_400_000;
    expect(recentlyDismissed(String(now - 29 * day), now)).toBe(true);
    expect(recentlyDismissed(String(now - 31 * day), now)).toBe(false);
    expect(recentlyDismissed(null, now)).toBe(false);
  });
});
