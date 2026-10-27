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
