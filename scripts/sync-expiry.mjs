// Writes workers/media/expiry.json from events/*.json: the Worker only accepts uploads for these events, and its daily
// cleanup deletes an event's media once its access window has passed.
// Run after adding or changing a client:   npm run deploy:worker   (it runs this first)
// Same dates as src/lib/expiry.js (majlis day 23:59:59 Malaysia time + accessDays; demo is permanent).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const DAY = 24 * 60 * 60 * 1000;
const out = {};
for (const file of readdirSync(join(root, "events")).filter((f) => f.endsWith(".json"))) {
  const e = JSON.parse(readFileSync(join(root, "events", file), "utf8"));
  out[e.slug] = e.permanent ? null : Date.parse(`${e.date}T23:59:59+08:00`) + (e.accessDays ?? 14) * DAY;
}
writeFileSync(join(root, "workers/media/expiry.json"), JSON.stringify(out, null, 2) + "\n");
console.log("workers/media/expiry.json:", out);
