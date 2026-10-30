import { describe, expect, it, vi } from "vitest";
import { sequence } from "../../src/lib/motion.js";
import { ENV_STATES, SEQUENCES, flapMs, initialsOf, linerFor } from "../../src/lib/envelope.js";
import { isToday, longDate } from "../../src/lib/when.js";
import { THEME_PRESETS, contrast, controlBorder, deriveTheme, inkProblem, mix, nightOf } from "../../src/lib/themes.js";

describe("sequence", () => {
  it("plays each state at its delay and can jump to the end", () => {
    vi.useFakeTimers();
    const seen: string[] = [];
    const run = sequence([["a", 0], ["b", 100], ["c", 300]], (s: string) => seen.push(s), { reduced: false });
    expect(seen).toEqual(["a"]);
    vi.advanceTimersByTime(150);
    expect(seen).toEqual(["a", "b"]);
    run.finish();
    expect(seen).toEqual(["a", "b", "c"]);
    vi.advanceTimersByTime(1000);
    expect(seen).toEqual(["a", "b", "c"]); // nothing plays twice after a jump
    vi.useRealTimers();
  });

  it("goes straight to the last state with reduced motion", () => {
    const seen: string[] = [];
    sequence([["a", 0], ["b", 100], ["c", 300]], (s: string) => seen.push(s), { reduced: true });
    expect(seen).toEqual(["c"]);
  });

  it("stops without applying anything more when cancelled", () => {
    vi.useFakeTimers();
    const seen: string[] = [];
    const run = sequence([["a", 0], ["b", 100]], (s: string) => seen.push(s), { reduced: false });
    run.cancel();
    vi.advanceTimersByTime(500);
    expect(seen).toEqual(["a"]);
    vi.useRealTimers();
  });
});

describe("envelope", () => {
  it("knows every state its sequences use, and each ceremony ends within 1.3 s of its last step", () => {
    for (const [name, steps] of Object.entries(SEQUENCES)) {
      for (const [state] of steps) expect(ENV_STATES[state as keyof typeof ENV_STATES], `${name}/${state}`).toBeTruthy();
      const lastDelay = steps[steps.length - 1][1] as number;
      expect(lastDelay, name).toBeLessThanOrEqual(1300);
    }
  });
  it("closes the flap faster than it opens", () => {
    expect(flapMs("closed")).toBe(400);
    expect(flapMs("open")).toBe(500);
  });
  it("maps the page decoration to a lining, and writes initials", () => {
    expect(linerFor("botanical")).toBe("botani");
    expect(linerFor("paper")).toBe("kertas");
    expect(linerFor("songket")).toBe("songket");
    expect(linerFor("minimal")).toBe("plain");
    expect(linerFor(undefined)).toBe("plain");
    expect(initialsOf("Aiman", "alyana")).toBe("A·A");
  });
});

describe("dates", () => {
  it("writes the long date in Malay and English", () => {
    expect(longDate("2026-10-28", "ms")).toBe("Rabu, 28 Oktober");
    expect(longDate("2026-10-28", "en")).toBe("Wednesday, 28 October");
    expect(longDate("2026-02-30")).toBe("");
    expect(longDate(null)).toBe("");
  });
  it("tells today in Malaysia, whatever the phone's zone", () => {
    const lateEveningUtc = Date.UTC(2026, 9, 27, 17, 0); // 28 Oct 01:00 in Malaysia
    expect(isToday("2026-10-28", lateEveningUtc)).toBe(true);
    expect(isToday("2026-10-27", lateEveningUtc)).toBe(false);
    expect(isToday("", lateEveningUtc)).toBe(false);
  });
});

describe("palette contrast", () => {
  const CREAM = "#F5EDE0";
  const sets = Object.values(THEME_PRESETS) as { name: string; ink: string; paper: string }[];
  // the lightest main colour the editor accepts (cream text just reaches 4.5 : 1), and a few awkward ones
  const customInks = ["#8C625B", "#4F6FA0", "#5A7A5A", "#8B4F4F"].filter((ink) => !inkProblem(ink));
  const all = [...sets.map((s) => ({ name: s.name, ink: s.ink, paper: s.paper })), ...customInks.map((ink) => ({ name: `custom ${ink}`, ink, paper: deriveTheme({ ink, accent: "#B98A3E" }).paper }))];

  it("has enough colours to test", () => {
    expect(sets.length).toBe(6);
    expect(customInks.length).toBeGreaterThanOrEqual(2);
  });

  for (const s of all) {
    it(`light page, ${s.name}: text 4.5, control outline 3, button text 4.5`, () => {
      expect(contrast("#5C4A3E", s.paper), "text2").toBeGreaterThanOrEqual(4.5);
      expect(contrast("#7A6450", s.paper), "text3 / muted").toBeGreaterThanOrEqual(4.5);
      expect(contrast(s.ink, s.paper), "heading").toBeGreaterThanOrEqual(4.5);
      expect(contrast(CREAM, s.ink), "button text").toBeGreaterThanOrEqual(4.5);
      expect(contrast(controlBorder(s.ink, s.paper), s.paper), "outline on paper").toBeGreaterThanOrEqual(3);
      expect(contrast(controlBorder(s.ink, s.paper), "#FFFCF7"), "outline on field").toBeGreaterThanOrEqual(3);
      expect(contrast("#8A2A1C", s.paper), "error text").toBeGreaterThanOrEqual(4.5);
    });
    it(`dark page, ${s.name}: text 4.5, control outline 3, button text 4.5`, () => {
      const night = nightOf(s.ink);
      const text2 = mix(night, CREAM, 0.74);
      expect(contrast(CREAM, night), "text").toBeGreaterThanOrEqual(4.5);
      expect(contrast(text2, night), "text2").toBeGreaterThanOrEqual(4.5);
      expect(contrast(mix(night, CREAM, 0.62), night), "outline").toBeGreaterThanOrEqual(3);
      expect(contrast(s.ink, CREAM), "button text on the cream button").toBeGreaterThanOrEqual(4.5);
      expect(contrast("#F2B8AC", night), "error text").toBeGreaterThanOrEqual(4.5);
      expect(contrast("#C9D69A", night), "success text").toBeGreaterThanOrEqual(4.5);
    });
  }
});

import { MOTION_KEY, storedMotion } from "../../src/lib/motion.js";
describe("the app's own reduced-motion setting", () => {
  it("is on only when it was set on this device, and never throws on blocked storage", () => {
    expect(storedMotion({ getItem: (k: string) => (k === MOTION_KEY ? "reduce" : null) })).toBe(true);
    expect(storedMotion({ getItem: () => null })).toBe(false);
    expect(storedMotion({ getItem: () => { throw new Error("blocked"); } })).toBe(false);
    expect(storedMotion(undefined)).toBe(false);
  });
});
