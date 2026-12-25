// A test of the installable app you can watch: a host's phone on the left, a guest's (then Warkah staff's) on the right, with captions.
//   npm run watch:pwa            opens two Chrome windows, about two minutes
//   HEADLESS=1 npm run watch:pwa the same without windows
// It builds the app, starts its own local Worker with an empty temporary database, fake emails and new push keys, and never reads
// api/.dev.vars or a live service. One thing leaves this computer: the encrypted test notifications go through Google's push service,
// as they would for a real host. The recording is saved to docs/pwa-test/ (never in git).
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(fileURLToPath(new URL("..", import.meta.url))), api = join(root, "api");
const headless = process.env.HEADLESS === "1", pace = headless ? 0.15 : 1;
const PORT = 8791, base = `http://localhost:${PORT}`, SEED = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
const tmp = mkdtempSync(join(tmpdir(), "warkah-watch-pwa-")), logFile = join(tmp, "worker.log"), out = join(root, "docs/pwa-test");
const run = (cmd, args, cwd, env = {}) => execFileSync(cmd, args, { cwd, env: { ...process.env, ...env }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const log = () => readFileSync(logFile, "utf8"), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const checks = [], opened = [], errors = [];
let worker;

async function start() {
  console.log("Preparing (build, empty local database)…");
  run("npx", ["vite", "build", "--outDir", join(tmp, "dist")], root, { VITE_API: "1" });
  run("npx", ["wrangler", "d1", "migrations", "apply", "warkah-kenang", "--local", "--persist-to", join(tmp, "state")], api, { CI: "1" });
  run("npx", ["wrangler", "d1", "execute", "warkah-kenang", "--local", "--persist-to", join(tmp, "state"), "--command", "INSERT INTO users(id,email,role,created_at) VALUES('staff','staf@example.test','admin',1)"], api);
  writeFileSync(join(tmp, "env"), ["OTP_PEPPER=local-watch-pwa-only", "EMAIL_MODE=fake", "PAYMENT_MODE=fake", `PUBLIC_ORIGIN=${base}`, "RESEND_API_KEY=", "EMAIL_FROM=", "EMAIL_REPLY_TO=", "CHIP_API_KEY=", "CHIP_SECRET_KEY=", "CHIP_BRAND_ID=",
    `ADMIN_TOTP_KEYS={"staff":"${SEED}"}`, run("node", ["scripts/make-vapid.mjs"], api)].join("\n"));
  const fd = openSync(logFile, "w");
  worker = spawn("npx", ["wrangler", "dev", "--port", String(PORT), "--ip", "127.0.0.1", "--assets", join(tmp, "dist"), "--persist-to", join(tmp, "state"), "--env-file", join(tmp, "env")], { cwd: api, stdio: ["ignore", fd, fd], detached: true });
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/api/health")).ok) break; } catch { /* not up yet */ } assert.ok(i < 80, "the local Worker did not start"); await wait(500); }
  assert.ok(!log().includes("defined in .dev.vars"), "real settings were loaded: stopping before anything is sent");
}

/** One phone-sized Chrome window with its own empty profile (push needs a real profile, not a private window). */
async function phone(name, x) {
  const context = await chromium.launchPersistentContext(join(tmp, name), {
    channel: "chrome", headless, viewport: { width: 500, height: 780 }, slowMo: headless ? 0 : 60, locale: "ms-MY", permissions: ["notifications"],
    args: [`--window-position=${x},20`, "--window-size=500,900"], ignoreDefaultArgs: ["--disable-background-networking"], recordVideo: { dir: join(tmp, "video"), size: { width: 500, height: 780 } }
  });
  const page = context.pages()[0] ?? await context.newPage(), startedAt = Date.now();
  page.setDefaultTimeout(15000); page.on("pageerror", (e) => errors.push(e.message));
  let caption = "";
  const paint = () => page.evaluate((text) => {
    let el = document.getElementById("watch-caption"); if (!text) return el?.remove();
    if (!el) { el = document.createElement("div"); el.id = "watch-caption"; el.style.cssText = "position:fixed;z-index:2147483647;left:10px;right:10px;bottom:10px;padding:12px 16px;border-radius:14px;background:#6B2119;color:#fff;font:600 15px/1.4 system-ui;pointer-events:none;box-shadow:0 8px 30px rgba(0,0,0,.35)"; document.documentElement.append(el); }
    el.textContent = text;
  }, caption).catch(() => {});
  page.on("load", paint);
  const say = async (text, ms = 2200) => { caption = `${name}: ${text}`; await paint(); await wait(ms * pace); };
  const self = { name, context, page, say, startedAt, video: page.video() }; opened.push(self); return self;
}
const ok = (text) => { checks.push(text); console.log("  ✓", text); };
const type = async (locator, text) => { await locator.click(); await locator.pressSequentially(text, { delay: 45 * pace }); };
const totp = () => {
  const key = Buffer.from([...SEED].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("").match(/.{8}/g).map((b) => parseInt(b, 2)));
  const step = Buffer.alloc(8); step.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const mac = createHmac("sha1", key).update(step).digest(); return String((mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1e6).padStart(6, "0");
};
async function signIn({ page, say }, email) {
  await say("log masuk dengan e-mel", 800);
  await type(page.locator("#sign-email"), email); await page.getByRole("button", { name: "Hantar kod", exact: true }).click(); await page.locator("#sign-code").waitFor();
  let code; for (let i = 0; i < 80 && !code; i++) { const text = log(), at = text.lastIndexOf(`to=${email}`); code = at >= 0 && text.slice(at).match(/\b\d{6}\b/)?.[0]; if (!code) await wait(100); }
  assert.ok(code, "no sign-in code in the local log"); await say(`kod log masuk (e-mel olok-olok): ${code}`, 1200); await page.locator("#sign-code").fill(code);
}
const card = (page, name) => page.locator(`.wk-install[aria-label="${name}"]`);
/** The notifications this device is showing right now, as its own service worker sees them. */
async function received(page, title, ms = 25000) {
  for (const end = Date.now() + ms; Date.now() < end; await wait(250)) {
    const found = await page.evaluate(async (t) => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => ({ title: n.title, body: n.body, url: n.data?.url })).find((n) => n.title === t), title).catch(() => null);
    if (found) return found;
  }
  throw new Error(`notification not received: ${title}`);
}
const tap = async ({ context }, title) => {
  const sw = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
  await sw.evaluate(async (t) => { const n = (await self.registration.getNotifications()).find((x) => x.title === t); self.dispatchEvent(new NotificationEvent("notificationclick", { notification: n })); }, title);
};

try {
  await start();
  const host = await phone("Tuan rumah", 40), { page: p } = host;
  console.log("\nHalaman utama dan pemasangan");
  await p.goto(base + "/"); await p.locator("#hero").waitFor(); const section = await p.locator("#aplikasi").count(); // the app section may be held back assert.equal(await p.locator('link[rel="manifest"]').count(), 0);
  await host.say("halaman utama", 600);
  if (section) {
  await p.locator("#aplikasi").evaluate((el) => el.scrollIntoView({ behavior: "smooth" })); await wait(3500 * pace);
  await p.locator(".mk-app-phone").evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "center" })); await wait(2500 * pace);
  await p.getByRole("link", { name: "Log masuk untuk memasang" }).click();
  } else await p.goto(base + "/app?intent=signin");
  ok("the public page does not offer the install to visitors"); await p.locator("#sign-email").waitFor(); await signIn(host, "tuanrumah@example.test"); await p.locator(".wk-owner-empty").waitFor(); ok("host signed in");
  const install = card(p, "Pasang aplikasi"), offered = await install.waitFor({ timeout: 12000 }).then(() => true, () => false);
  assert.ok(offered, "Chrome did not offer the install"); await host.say("Chrome sendiri menawarkan pemasangan. (Ujian ini tidak memasangnya pada Mac anda.)", 3500); ok("Chrome itself offers the install");
  await install.getByRole("button", { name: "Tutup" }).click();

  console.log("\nNotifikasi");
  const bell = card(p, "Notifikasi"); await bell.waitFor(); await host.say("hidupkan notifikasi", 1500); await bell.getByRole("button", { name: "Hidupkan" }).click(); await bell.waitFor({ state: "hidden", timeout: 90000 });
  await host.say("menunggu notifikasi pertama melalui Google…", 300); await received(p, "Notifikasi dihidupkan"); await host.say("diterima: \"Notifikasi dihidupkan\"", 2500); ok("first real notification arrived through Google's push service");

  await host.say("cipta majlis", 800); await p.getByRole("button", { name: "Cipta majlis percuma", exact: true }).first().click(); await p.locator('.wk-create-kinds input[value="wedding"]').check(); await wait(700 * pace); await p.getByRole("button", { name: "Seterusnya", exact: true }).click(); await p.locator("#create-partner1").waitFor();
  await type(p.locator("#create-partner1"), "Aiman"); await type(p.locator("#create-partner2"), "Alyana"); await p.getByRole("button", { name: "Seterusnya", exact: true }).click();
  await type(p.locator("#create-eventName"), "Resepsi"); await p.getByRole("button", { name: "Seterusnya", exact: true }).click();
  await p.locator("#create-weddingDate").fill(new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10)); await p.getByRole("button", { name: "Seterusnya", exact: true }).click(); await wait(600 * pace);
  await p.getByRole("button", { name: "Cipta majlis percuma", exact: true }).click();
  let slug; for (let i = 0; i < 60 && !slug; i++) { slug = await p.evaluate(async () => (await (await fetch("/api/weddings")).json()).weddings[0]?.events[0]?.slug); await wait(200); }
  assert.ok(slug, "the event was not created"); ok("event created in the wizard"); await host.say("majlis siap. Sekarang giliran tetamu →", 2000);

  console.log("\nTetamu");
  const guest = await phone("Tetamu", 620), { page: g } = guest;
  await g.goto(`${base}/${slug}`); await g.getByRole("button", { name: "Cipta kenangan" }).waitFor(); assert.equal(await g.locator('link[rel="manifest"]').count(), 0);
  await guest.say("buka pautan QR. Tiada aplikasi, tiada log masuk", 2200); await g.locator(".ho-seal").click(); await wait(2500 * pace); await g.getByRole("button", { name: "Cipta kenangan" }).click();
  await g.getByRole("button", { name: /Tulis ucapan/ }).click(); await guest.say("tulis ucapan", 500);
  await type(g.locator("input:visible:not([type=checkbox])").first(), "Mak Long"); await type(g.locator("textarea:visible").first(), "Selamat pengantin baru! Semoga bahagia hingga ke Jannah."); await g.locator("#consent-box").check();
  await g.getByRole("button", { name: "Hantar ucapan" }).click(); await guest.say("ucapan dihantar", 300); ok("guest sent a wish with no app, account or install offer");

  const title = "1 kenangan menunggu kelulusan", note = await received(p, title);
  await host.say(`notifikasi: "${title}" · ${note.body}`, 3500); assert.doesNotMatch(JSON.stringify(note), /Mak Long|Selamat/); ok(`host notified through Google: "${title}", without the guest's name or words`);
  await tap(host, title); await p.waitForURL(`**/${slug}/admin?tab=semakan`); await p.getByText("Mak Long").first().waitFor(); await host.say("tekan notifikasi: terus ke Semakan", 2500); ok("tapping it opens Semakan");
  await p.locator(".qbtn.yes").first().click(); let live = 0; for (let i = 0; i < 50 && !live; i++) { live = await g.evaluate(async (s) => (await (await fetch(`/api/e/${s}/memories?x=${Math.random()}`)).json()).memories.length, slug); await wait(200); }
  assert.equal(live, 1); await host.say("diluluskan", 1500); await g.goto(`${base}/${slug}/wall`); await g.getByText(/Selamat pengantin baru/).first().waitFor(); await guest.say("ucapan muncul di dinding", 3000); ok("approved wish appears on the guest wall");

  console.log("\nTanpa internet");
  await host.context.setOffline(true); await p.locator(".wk-offline").waitFor(); await host.say("internet terputus semasa dashboard dibuka", 2500); await p.reload().catch(() => {}); await p.getByText("Tiada sambungan internet", { exact: true }).waitFor(); await host.say("buka semula tanpa internet", 2500);
  await host.context.setOffline(false); await p.locator(".wk-dashboard").waitFor(); await host.say("internet kembali: pulih sendiri", 2200); ok("offline page shows, then recovers by itself");
  await guest.context.close();

  console.log("\nStaf Warkah");
  const staff = await phone("Staf Warkah", 620), { page: s } = staff;
  await s.goto(base + "/app?intent=signin"); await s.locator("#sign-email").waitFor(); await signIn(staff, "staf@example.test"); await s.getByText("aplikasi pengesah").waitFor(); await staff.say("kod kedua daripada aplikasi pengesah", 1500); await s.locator("#sign-code").fill(totp());
  await s.getByRole("button", { name: "Admin Warkah" }).waitFor(); ok("staff signed in with an authenticator code");
  const pasang = card(s, "Pasang aplikasi"); if (await pasang.waitFor({ timeout: 12000 }).then(() => true, () => false)) await pasang.getByRole("button", { name: "Tutup" }).click();
  await card(s, "Notifikasi").getByRole("button", { name: "Hidupkan" }).click(); await staff.say("mendaftar peranti dengan Google (kali pertama boleh ambil masa)…", 0); await card(s, "Notifikasi").waitFor({ state: "hidden", timeout: 90000 }); await received(s, "Notifikasi dihidupkan"); await staff.say("notifikasi staf dihidupkan", 1800);
  await host.say("pelanggan mendaftar satu lagi majlis", 1500); await p.evaluate(() => fetch("/api/weddings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ partner1: "Hana", partner2: "Danial" }) }));
  const news = await received(s, "Pendaftaran baharu"); assert.doesNotMatch(JSON.stringify(news), /Hana|Danial|@/); await staff.say("notifikasi: \"Pendaftaran baharu\"", 3000); ok("staff notified of a new sign-up, without customer details");
  await tap(staff, "Pendaftaran baharu"); await s.waitForURL("**/app/admin"); await s.getByText("Hana & Danial").first().waitFor(); await staff.say("tekan notifikasi: terus ke Admin Warkah", 3000); ok("tapping it opens Admin Warkah");

  await p.goto(base + "/app"); await p.locator(".wk-owner-account .wk-menu > button").click(); await p.getByRole("menuitem", { name: "Log keluar" }).click(); await p.locator("#sign-email").waitFor();
  assert.equal(await p.evaluate(async () => (await (await navigator.serviceWorker.ready).pushManager.getSubscription()) === null), true); await host.say("log keluar: notifikasi pada peranti ini dihentikan", 2500); ok("signing out stops notifications on that device");
  assert.deepEqual(errors, []); ok("no page errors");
  console.log(`\nSEMUA LULUS / ALL PASSED: ${checks.length} checks`);
  await Promise.all([host.say(`semua lulus: ${checks.length} semakan ✓`, 6000), staff.say(`semua lulus: ${checks.length} semakan ✓`, 6000)]);
} catch (e) {
  process.exitCode = 1; console.error("\nGAGAL / FAILED:", e.message); console.error(log().split("\n").filter((l) => /ERROR|push/i.test(l)).slice(-8).join("\n"));
  for (const [i, o] of opened.entries()) await o.page.screenshot({ path: join(tmpdir(), `warkah-watch-pwa-failed-${i}.png`) }).then(() => console.error("screenshot:", join(tmpdir(), `warkah-watch-pwa-failed-${i}.png`)), () => {});
} finally {
  for (const o of opened) await o.context.close().catch(() => {});
  if (worker) try { process.kill(-worker.pid); } catch { /* already stopped */ }
  try { // host on the left, guest then staff on the right, each starting when its window opened
    const files = await Promise.all(opened.map((o) => o.video.path())), at = opened.map((o) => ((o.startedAt - opened[0].startedAt) / 1000).toFixed(2));
    if (files.length === 3) {
      mkdirSync(out, { recursive: true }); const total = ((Date.now() - opened[0].startedAt) / 1000).toFixed(2);
      run("ffmpeg", ["-y", ...files.flatMap((f) => ["-i", f]), "-filter_complex", `color=c=0xF3F3F3:s=1020x780:r=25:d=${total}[bg];[bg][0:v]overlay=0:0[a];[1:v]setpts=PTS+${at[1]}/TB[g];[a][g]overlay=520:0:eof_action=pass[b];[2:v]setpts=PTS+${at[2]}/TB[s];[b][s]overlay=520:0:eof_action=pass`, "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(out, "pwa-test.mp4")], root);
      console.log("Recording:", join(out, "pwa-test.mp4"));
    }
  } catch (e) { console.warn("no recording:", e.message.split("\n")[0]); }
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); // only what this run made
}
