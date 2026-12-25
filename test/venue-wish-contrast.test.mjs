import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The card behind a wish on the TV table is the event's ink colour; the words on it must be cream, never ink on ink.
test("venue wish cards keep their words readable", () => {
  const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  assert.match(css, /\.tvp\.is-wish \{ background: var\(--ink, #6B2119\)/);
  assert.match(css, /\.tvp\.is-wish \.wk-memory-sender[^{]*\{ color: #FBF7F0; \}/);
});

// Every colour set a couple can have (the picker, the older saved ones, and their own colours, which the editor only accepts at 4.5 : 1 against cream)
// keeps those cream words at 4.5 : 1 or better on the venue screen.
test("venue wish card words reach 4.5 : 1 on every theme's ink", async () => {
  const { THEME_PRESETS, LEGACY_THEME_PRESETS } = await import("../shared/themes.ts");
  const { contrast, ON_INK, MIN_CONTRAST, inkProblem } = await import("../src/lib/themes.js");
  const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  const words = css.match(/\.tvp\.is-wish \.wk-memory-sender[^{]*\{ color: (#[0-9A-Fa-f]{6}); \}/)[1];
  const themes = [...Object.values(THEME_PRESETS), ...Object.values(LEGACY_THEME_PRESETS)];
  assert.ok(themes.length >= 18);
  for (const theme of themes) {
    const ratio = contrast(theme.ink, words);
    assert.ok(ratio >= 4.5, `${theme.name} ${theme.ink}: ${ratio.toFixed(2)} : 1`);
  }
  // own colours: the editor turns away any main colour below 4.5 : 1 against ON_INK, and the venue cream is no darker than ON_INK
  assert.equal(MIN_CONTRAST, 4.5);
  assert.ok(contrast(words, "#000000") >= contrast(ON_INK, "#000000"));
  assert.ok(inkProblem("#B98A3E"), "a light gold main colour is refused");
  assert.equal(inkProblem("#1F3A5F"), "");
});
