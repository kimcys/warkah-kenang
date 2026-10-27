// Captures every page and state of the system for the UI audit. Local Worker only.
//   PW_DIR=<dir with playwright-core> BASE=http://localhost:8794 OUT=docs/ui-audit STATE=<seed state.json> DEV_LOG=<log> node scripts/ui-audit/capture.mjs [area ...]
import { BASE, DESKTOP, MOBILE, STATE, api, codeFor, context, launch, manifest, saveManifest, section, sleep, snap, step } from "./capture-core.mjs";
import { sections } from "./sections.mjs";

const only = process.argv.slice(2);
const browser = await launch();
for (const [name, fn] of Object.entries(sections)) {
  if (only.length && !only.includes(name)) continue;
  await section(name, () => fn({ browser, BASE, STATE, context, snap, step, sleep, api, codeFor, MOBILE, DESKTOP }));
}
saveManifest();
await browser.close();
console.log(`done: ${manifest.length} screenshots`);
