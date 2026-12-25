import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The card behind a wish on the TV table is the event's ink colour; the words on it must be cream, never ink on ink.
test("venue wish cards keep their words readable", () => {
  const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  assert.match(css, /\.tvp\.is-wish \{ background: var\(--ink, #6B2119\)/);
  assert.match(css, /\.tvp\.is-wish \.wk-memory-sender[^{]*\{ color: #FBF7F0; \}/);
});
