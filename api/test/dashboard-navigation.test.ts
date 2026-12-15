import { describe, expect, it } from "vitest";
import { DASHBOARD_SECTIONS, accountEventPath, dashboardPath, dashboardReturnTab, eventEditorPath, eventLinksPath, eventToolPath, guestPreviewPath, managementReturnPath, ownedEvent, screenPreviewPath, selectedEventIndex } from "../../src/lib/dashboard-navigation.js";

const weddings = [
  { id: "other-wedding", events: [{ slug: "other-event" }] },
  { id: "selected-wedding", events: [{ slug: "akad" }, { slug: "resepsi" }] }
];

describe("dashboard event navigation", () => {
  it("opens the guest-facing route with a fresh config and the welcome experience", () => {
    expect(guestPreviewPath("resepsi")).toBe("/resepsi?preview=1&welcome=1");
  });
  it("edits the selected owned event and returns to the same dashboard section", () => {
    expect(eventEditorPath(weddings, "resepsi", "semakan")).toBe("/app/edit/selected-wedding?event=resepsi&returnTab=semakan");
    expect(eventEditorPath(weddings, "akad", "tetapan")).toBe("/app/edit/selected-wedding?event=akad&returnTab=tetapan");
    expect(weddings[1].events.map((e) => e.slug)).toEqual(["akad", "resepsi"]);
  });
  it("never routes to another wedding when the selected event is absent", () => {
    expect(eventEditorPath(weddings, "missing-event", "ringkasan")).toBeNull();
    expect(eventEditorPath([], "resepsi")).toBeNull();
  });
  it("only allows known dashboard tabs for editor return navigation", () => {
    expect(dashboardReturnTab("muat")).toBe("muat");
    expect(dashboardReturnTab("https://example.com")).toBe("ringkasan");
    expect(dashboardReturnTab(null)).toBe("ringkasan");
    expect(eventEditorPath(weddings, "resepsi", "other")).toContain("returnTab=ringkasan");
  });
});


describe("connected account and dashboard navigation", () => {
  it("defines all five sections (the setup tab was removed) inside the event dashboard", () => {
    expect(DASHBOARD_SECTIONS.map(([id]) => id)).toEqual(["ringkasan", "semakan", "kuiz", "muat", "tetapan"]);
    for (const [id] of DASHBOARD_SECTIONS) expect(dashboardPath("resepsi", id)).toBe(`/resepsi/admin?tab=${id}`);
  });
  it("keeps QR details on an explicit reloadable account route", () => {
    expect(eventLinksPath("resepsi")).toBe("/app/links/resepsi");
    expect(ownedEvent(weddings, "resepsi")?.w.id).toBe("selected-wedding");
    expect(ownedEvent(weddings, "missing")).toBeNull();
    const entries = weddings.flatMap(w => w.events.map(e => ({w,e})));
    expect(selectedEventIndex(entries,"resepsi")).toBe(2);
    expect(selectedEventIndex(entries,"missing")).toBe(0);
  });
  it("returns tools and editors to the actual management origin, never the public page", () => {
    expect(managementReturnPath("resepsi",{returnTo:"app"})).toBe(accountEventPath("resepsi"));
    expect(managementReturnPath("resepsi",{returnTo:"links"})).toBe(eventLinksPath("resepsi"));
    expect(managementReturnPath("resepsi",{returnTab:"muat"})).toBe("/resepsi/admin?tab=muat");
    expect(managementReturnPath("resepsi",{setup:true})).toBe("/resepsi/admin?tab=ringkasan");
    expect(managementReturnPath("resepsi",{returnTo:"https://example.com",returnTab:"invalid"})).toBe("/resepsi/admin?tab=ringkasan");
    expect(eventEditorPath(weddings,"resepsi","ringkasan","app")).toContain("event=resepsi&returnTab=ringkasan&returnTo=app");
    expect(eventToolPath("resepsi","standee","ringkasan","links")).toBe("/resepsi/standee?returnTab=ringkasan&returnTo=links");
    expect(screenPreviewPath("resepsi","tetapan")).toBe("/resepsi/slideshow?preview=1&returnTab=tetapan");
  });
});
