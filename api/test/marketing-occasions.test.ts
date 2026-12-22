import { describe, expect, it } from "vitest";
import EN from "../../src/lib/i18n-en.js";
import occasions from "../../src/lib/marketing-occasions.js?raw";
import home from "../../src/screens/home-v2.js?raw";
import sections from "../../src/lib/marketing-sections.js?raw";
import { EVENT_KINDS } from "../../shared/event-kinds";

const tStrings = (src: string) => [...src.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);

describe("the 'Satu warkah untuk setiap majlis' section", () => {
  it("is on the home page in place of the culture showcase", () => {
    expect(home).toContain("everyOccasion()");
    expect(home).not.toMatch(/weddingPhotography|cultural-showcase/);
    expect(sections).not.toMatch(/cultural-showcase/);
  });
  it("has an example for every kind of event", () => {
    for (const kind of EVENT_KINDS) expect(occasions, kind).toMatch(new RegExp(`\\b${kind}: \\{ hashtag:`));
  });
  it("has English for every line it shows, including the heading", () => {
    const heading = ["Untuk setiap majlis", "Satu warkah untuk setiap majlis.", "Perkahwinan, hari jadi, rumah terbuka, majlis korporat, kesyukuran dan banyak lagi. Tetamu mengimbas kod QR yang sama dan meninggalkan kenangan."];
    for (const s of [...tStrings(occasions), ...heading]) expect((EN as Record<string, string>)[s], s).toBeTruthy();
  });
  it("never offers an ethnicity to choose from, and never claims the layout changes per event", () => {
    for (const word of ["Melayu", "Cina", "India", "Malay", "Chinese", "Indian"]) expect(occasions, word).not.toContain(`"${word}"`);
    expect(occasions).not.toContain("Reka letak sama untuk setiap majlis");   // the owner removed this note (22 Dec 2026)
  });
  it("shows the real guest page (cover, buttons, recent prints), with a real photo for each kind that has one", () => {
    expect(occasions).toMatch(/const photo = info\.id === "wedding" \? sitePhoto\("sofa-kiss"\) : occasionPhoto\(info\.id\)/);
    expect(occasions).toContain("drawnCover(theme)"); // the same cover a guest page draws when the host has no photo
    expect(occasions).toContain('from "./guest-print.js"'); // the same "recent" prints as the guest page
    expect(occasions).toContain('class: "gl gl-photo mk-occ-page"');
    expect(occasions).toContain("THEME_PRESETS");
  });
});
