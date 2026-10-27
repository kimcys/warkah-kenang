import { expect, it } from "vitest";
import { isValidSlug } from "../../shared/slugs";

it("accepts normal slugs and rejects reserved or malformed ones", () => {
  expect(isValidSlug("aiman-and-alyana")).toBe(true);
  expect(isValidSlug("api")).toBe(false);
  expect(isValidSlug("studio")).toBe(false);
  expect(isValidSlug("-bad")).toBe(false);
  expect(isValidSlug("Has-Caps")).toBe(false);
  expect(isValidSlug("a")).toBe(false);
});

it("keeps the app's own folder names free", () => {
  expect(isValidSlug("assets")).toBe(false);
  expect(isValidSlug("brand")).toBe(false);
});

it("keeps the public pages free (the home page's pricing and the demo)", () => {
  for (const s of ["harga", "pricing", "demo"]) expect(isValidSlug(s)).toBe(false);
});
