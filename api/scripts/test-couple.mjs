#!/usr/bin/env node
// Plants (or removes) one clearly-labelled test couple in a D1 database, with a ready-made sign-in cookie, so the payment path can be
// tested where email sign-in is not available yet. Everything it creates has an id starting "chip-e2e-", and `cleanup` removes exactly that.
//
//   npm run test-couple -- plant               local database
//   npm run test-couple -- plant --remote      the real staging database
//   npm run test-couple -- cleanup [--remote]
//
// The cookie it prints is a real session for the test user (valid 2 hours). Treat it like a password until you run cleanup.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [action, ...flags] = process.argv.slice(2);
const remote = flags.includes("--remote");
if (!["plant", "cleanup"].includes(action)) {
  console.error("Usage: npm run test-couple -- plant|cleanup [--remote]");
  process.exit(2);
}

const ID = { user: "chip-e2e-user", wedding: "chip-e2e-wedding", event: "chip-e2e-event" };
const run = (file) => execFileSync("npx", ["wrangler", "d1", "execute", "warkah-kenang", remote ? "--remote" : "--local", "--file", file], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const withSql = (sql) => {
  const dir = mkdtempSync(join(tmpdir(), "test-couple-"));
  const file = join(dir, "q.sql");
  try { writeFileSync(file, sql); return run(file); } finally { rmSync(dir, { recursive: true, force: true }); }
};

const CLEANUP = `
DELETE FROM payment_events WHERE order_id IN (SELECT id FROM orders WHERE wedding_id = '${ID.wedding}');
DELETE FROM orders WHERE wedding_id = '${ID.wedding}';
DELETE FROM memories WHERE event_id = '${ID.event}';
DELETE FROM events WHERE wedding_id = '${ID.wedding}';
DELETE FROM entitlements WHERE wedding_id = '${ID.wedding}';
DELETE FROM weddings WHERE id = '${ID.wedding}';
DELETE FROM sessions WHERE user_id = '${ID.user}';
DELETE FROM users WHERE id = '${ID.user}';
`;

if (action === "cleanup") {
  withSql(CLEANUP);
  console.log(`Removed the test couple (${remote ? "remote" : "local"} database).`);
  process.exit(0);
}

const token = randomBytes(32).toString("base64url");
const hash = createHash("sha256").update(token).digest("hex"); // the database stores only the hash, like real sessions
const now = Date.now();
const malaysiaDay = new Date(now + 8 * 3_600_000).toISOString().slice(0, 10);
const starts = Date.parse(`${malaysiaDay}T00:00:00+08:00`);
withSql(`${CLEANUP}
INSERT INTO users (id, email, role, created_at) VALUES ('${ID.user}', 'chip-e2e@example.invalid', 'couple', ${now});
INSERT INTO sessions (id_hash, user_id, expires_at, created_at) VALUES ('${hash}', '${ID.user}', ${now + 2 * 3_600_000}, ${now});
INSERT INTO weddings (id, owner_user_id, slug, partner1, partner2, wedding_date, theme_json, created_at) VALUES ('${ID.wedding}', '${ID.user}', 'chip-e2e-wedding', 'Sandbox', 'Test', '${malaysiaDay}', '{}', ${now});
INSERT INTO entitlements (wedding_id, package, event_slots, photo_cap, video_max_s, voice_max_s, frames_cap, access_days, flags_json, updated_at) VALUES ('${ID.wedding}', 'preview', 1, 10, 0, 15, 1, 3, '{}', ${now});
INSERT INTO events (id, wedding_id, slug, name, starts_at, hashtag, event_code, settings_json, accepting_uploads, created_at) VALUES ('${ID.event}', '${ID.wedding}', 'chip-e2e-event', 'Sandbox payment test', ${starts}, '#SandboxTest', 'CHIPE2', '{"autoApprove":"off","thanks":"","prompts":[],"quiz":[]}', 1, ${now});
`);
console.log(`Planted the test couple (${remote ? "remote" : "local"} database). It expires in 2 hours.`);
console.log(`wedding id : ${ID.wedding}`);
console.log(`cookie     : __Host-session=${token}`);
console.log(`\nclean up with: npm run test-couple -- cleanup${remote ? " --remote" : ""}`);
