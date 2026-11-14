import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import postcss from "postcss";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";
import config from "../tailwind.config.js";
import { scopedTailwindDefaults } from "../postcss.config.js";
import { guestClasses } from "../src/design/guest-classes.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const entry = await read("../src/styles/redesign.css");
let input = entry;
for (const [, file] of entry.matchAll(/@import "\.\/([^"]+\.css)";/g)) input = input.replace(`@import "./${file}";`, await read(`../src/styles/${file}`));
const result = await postcss([tailwindcss({ ...config, content: [...config.content, { raw: "tw-translate-x-1 tw-ring-2" }] }), scopedTailwindDefaults(), autoprefixer()]).process(input, { from: new URL("../src/styles/redesign.css", import.meta.url).pathname });

test("compiled handoff styles and Tailwind defaults cannot reset unconverted screens", () => {
  const escaped = [];
  result.root.walkRules((rule) => {
    if (rule.parent.type === "atrule" && /keyframes$/.test(rule.parent.name)) return;
    for (const selector of rule.selectors) {
      if (!selector.includes(".wk-ui") && !selector.includes(".wk-owner-") && !selector.includes(".wk-signin") && !selector.includes(".wk-market") && selector !== "#app:has(> .wk-foundation)") escaped.push(selector);
    }
  });
  assert.deepEqual(escaped, []);
  assert.doesNotMatch(result.css, /\.(?:hv-|ho-|env(?:\b|-)|ps(?:\b|-)|ty-print)/);
  assert.doesNotMatch(result.css, /@(?:tailwind|apply)\b/);
});

test("transform utilities work inside the scope without global Tailwind initializers", () => {
  let defaults = false, transform = false;
  result.root.walkRules((rule) => {
    for (const node of rule.nodes) {
      if (node.prop === "--tw-translate-y" && node.value === "0") { assert.ok(rule.selector.includes(".wk-ui")); defaults = true; }
      if (node.prop === "transform" && rule.selector.includes(".tw-translate-x-1")) { assert.ok(rule.selector.includes(".wk-ui")); transform = true; }
    }
  });
  assert.ok(defaults && transform);
});

test("the full finite guest component layer compiles before screen migration", () => {
  for (const name of guestClasses) assert.ok(result.css.includes(`.${name}`), `Missing ${name}`);
  assert.ok(result.css.includes('[data-frame="botani"]'));
  assert.ok(result.css.includes('[data-frame="marun"]'));
});

test("new fonts are local WOFF2 and cannot replace legacy Jost/Cormorant faces", async () => {
  const fonts = await read("../src/styles/fonts.css");
  assert.doesNotMatch(fonts, /font-family:\s*['"](?:Jost|Cormorant Garamond)['"]/);
  for (const [, file] of fonts.matchAll(/url\(\/fonts\/([^)]+)\)/g)) {
    const bytes = await readFile(new URL(`../public/fonts/${file}`, import.meta.url));
    assert.equal(bytes.subarray(0, 4).toString(), "wOF2");
  }
});
