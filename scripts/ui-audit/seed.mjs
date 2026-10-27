// Builds the sample data the UI audit screenshots show: couples, weddings in every package state, events with covers, themes,
// frames, wall settings, and a few dozen memories with comments and reactions. Runs against a LOCAL Worker only.
//   node scripts/ui-audit/seed.mjs <base url> <dev log file> <state file>
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { frameOverlay, scene } from "./images.mjs";

const [BASE, LOG, STATE] = process.argv.slice(2);
if (!/^http:\/\/localhost:\d+$/.test(BASE || "")) { console.error("Refusing to seed anything but a local Worker."); process.exit(2); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = (q) => execFileSync("npx", ["wrangler", "d1", "execute", "warkah-kenang", "--local", ...(process.env.PERSIST ? ["--persist-to", process.env.PERSIST] : []), "--command", q], { cwd: new URL("../../api", import.meta.url).pathname, stdio: ["ignore", "pipe", "pipe"] });

async function signIn(email) {
  const jar = {};
  const req = await fetch(`${BASE}/api/auth/otp/request`, { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ email }) });
  if (!req.ok) throw new Error(`otp request ${req.status}`);
  let code;
  for (let i = 0; i < 20 && !code; i++) { await sleep(300); const m = [...readFileSync(LOG, "utf8").matchAll(new RegExp(`to=${email.replace(/[.+]/g, "\\$&")}[\\s\\S]*?(\\d{6})`, "g"))].pop(); code = m?.[1]; }
  if (!code) throw new Error("no code in log for " + email);
  const ver = await fetch(`${BASE}/api/auth/otp/verify`, { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ email, code }) });
  if (!ver.ok) throw new Error(`verify ${ver.status}`);
  return (ver.headers.get("set-cookie") || "").split(";")[0];
}
const call = (cookie) => async (method, path, body) => {
  const res = await fetch(`${BASE}${path}`, { method, headers: { Cookie: cookie, Origin: BASE, ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}) }, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 200)}`);
  return json;
};
const form = (fields, file, name = "a.png", type = "image/png") => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) if (v != null) f.set(k, String(v)); if (file) f.set("file", new Blob([file], { type }), name); return f; };

const state = {};
const couple = await signIn("aiman.alyana@example.com");
const admin = await signIn("admin@warkah.test");
sql("UPDATE users SET role='admin' WHERE email='admin@warkah.test'");
const C = call(couple), A = call(admin);
state.coupleCookie = couple; state.adminCookie = admin;

// ----- weddings
const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const day = (n) => new Date(Date.parse(today) + n * 864e5).toISOString().slice(0, 10);
const wA = (await C("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", partner1Full: "Muhammad Aiman Hakim", partner2Full: "Nur Alyana Kaisara", weddingDate: today, venue: "Dewan Seri Endon, Putrajaya", address: "Presint 15, Putrajaya", slug: "aiman-alyana" })).wedding;
const wB = (await C("POST", "/api/weddings", { partner1: "Hakim", partner2: "Sarah", weddingDate: today, venue: "Rumah Pengantin, Shah Alam", slug: "hakim-sarah" })).wedding;
const wC = (await C("POST", "/api/weddings", { partner1: "Farid", partner2: "Nadia", weddingDate: today, venue: "Hotel Grand Bluewave, Shah Alam", slug: "farid-nadia" })).wedding;
const wD = (await A("POST", "/api/weddings", { partner1: "Zul", partner2: "Mira", weddingDate: day(-30), slug: "zul-mira" })).wedding;
await A("POST", `/api/weddings/${wD.id}/events`, { name: "Majlis Resepsi", slug: "zul-mira" }); // free package, long past: the "sealed" page
await A("POST", `/api/admin/weddings/${wA.id}/grant`, { package: "penuh", amountSen: 14900, note: "Pindahan bank, rujukan 20261027A" });
await A("POST", `/api/admin/weddings/${wC.id}/grant`, { package: "foto", amountSen: 7900, note: "DuitNow QR, tangkapan skrin diterima" });
state.weddings = { A: wA.id, B: wB.id, C: wC.id, D: wD.id };

const evAkad = (await C("POST", `/api/weddings/${wA.id}/events`, { name: "Majlis Akad Nikah", slug: "aiman-alyana-akad", hashtag: "#AimanAlyanaAkad" })).event;
const evRes = (await C("POST", `/api/weddings/${wA.id}/events`, { name: "Majlis Resepsi", slug: "aiman-alyana-resepsi", date: day(1), hashtag: "#AimanAlyana2026" })).event;
const evB = (await C("POST", `/api/weddings/${wB.id}/events`, { name: "Majlis Resepsi", slug: "hakim-sarah", hashtag: "#HakimSarah" })).event;
const evC = (await C("POST", `/api/weddings/${wC.id}/events`, { name: "Majlis Walimatulurus", slug: "farid-nadia", hashtag: "#FaridNadia" })).event;
state.events = { akad: evAkad, resepsi: evRes, hakim: evB, farid: evC };

// ----- design, settings, covers
await C("PATCH", `/api/weddings/${wA.id}`, { theme: { name: "midnight", ink: "#1B2A4A", accent: "#C8A24A", soft: "#CBD3E6", paper: "#F3F4F8", layout: "framed", decoration: "songket" } });
await C("PATCH", `/api/weddings/${wC.id}`, { theme: { name: "lover", ink: "#7A1F3D", accent: "#C2576F", soft: "#F0C9D1", paper: "#FBF1F2", layout: "framed", decoration: "botanical" } });
const cover = (seed) => form({}, scene(1200, 1000, seed), "cover.png");
await C("PUT", `/api/events/${evAkad.id}/cover`, cover(3));
await C("PUT", `/api/events/${evRes.id}/cover`, cover(8));
await C("PUT", `/api/events/${evRes.id}/frame-overlay`, form({}, frameOverlay(), "frame.png"));
await C("PATCH", `/api/events/${evAkad.id}`, { settings: { autoApprove: "all", welcome: "Terima kasih kerana hadir menyaksikan akad nikah kami. Doakan kami!", time: "10:00", location: "Masjid Putra, Putrajaya", welcomeScreen: true, thanks: "Jazakallahu khairan, doa anda amat kami hargai.", frames: ["songket", "polaroid", "themed", "minimal", "strip-cream", "none"] } });
await C("PATCH", `/api/events/${evRes.id}`, { settings: {
  autoApprove: "text", welcome: "Selamat datang ke majlis resepsi kami. Tinggalkan kenangan, doa dan gambar terbaik anda!", time: "19:30", location: "Dewan Seri Endon, Putrajaya", welcomeScreen: true,
  thanks: "Terima kasih kerana meraikan hari bahagia kami.", prompts: ["Gambar bersama pengantin", "Gambar meja anda", "Gaya paling kelakar"],
  quiz: [{ q: "Di mana Aiman dan Alyana pertama kali berjumpa?", options: ["Universiti", "Pejabat", "Majlis kenduri", "Kedai buku"], answer: 0 }, { q: "Apa makanan kegemaran Alyana?", options: ["Nasi lemak", "Laksa", "Pizza"], answer: 1 }, { q: "Berapa lama mereka berkawan sebelum bertunang?", options: ["1 tahun", "3 tahun", "5 tahun"], answer: 1 }],
  wall: { layout: "galeri", seconds: 7, showWishes: true, showQr: true, showTicker: true, musicUrl: "https://www.youtube.com/playlist?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf" },
  frames: ["custom", "marun", "polaroid", "themed", "strip-cream", "strip-maroon", "none"] } });
await C("PATCH", `/api/events/${evB.id}`, { settings: { autoApprove: "off", welcome: "Selamat datang! Kongsi gambar dan ucapan anda." } });
await C("PATCH", `/api/events/${evC.id}`, { acceptingUploads: false, settings: { welcome: "Terima kasih kerana hadir.", time: "20:00" } });

// ----- memories: sent the way guests send them (so they count as guest memories); a few couple "throwback" photos too
await C("PATCH", `/api/events/${evRes.id}`, { settings: { autoApprove: "all" } }); // everything goes live while seeding; set back below
await C("PATCH", `/api/events/${evB.id}`, { settings: { autoApprove: "all" } });
const names = ["Mak Long", "Kak Ain", "Abang Zul", "Pak Su", "Nurul", "Haziq", "Auntie Mei", "Danial", "Syafiqah", "Tok Wan", "Faris", "Mira", "Amir", "Liyana", "Zaid", "Hana"];
const tones = ["cream", "maroon", "taupe", "night"];
const wishes = ["Semoga berkekalan hingga ke syurga. Aamiin!", "Tahniah Aiman dan Alyana! Bahagia selalu.", "Barakallahulakuma wa baraka alaikuma wa jama'a bainakuma fi khair.", "Moga jadi suami isteri yang soleh dan solehah.", "Tak sangka dah tiba hari ini. Sayang korang berdua!", "Selamat pengantin baru! Cepat-cepat dapat baby ye."];
let serial = 0;
const G = async (slug, fields, file, name, type) => {
  const res = await fetch(`${BASE}/api/e/${slug}/memories`, { method: "POST", headers: { Origin: BASE, "cf-connecting-ip": `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` }, body: form({ ...fields, clientId: `ui-audit-${++serial}-abcdefgh` }, file, name, type) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`guest send ${slug} ${res.status} ${JSON.stringify(json)}`);
  return json.memory.id;
};
const OWNER = (id, fields, file, name, type) => C("POST", `/api/events/${id}/memories`, form(fields, file, name, type));
const webm = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(4096)]);
const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from("ftypisom"), Buffer.alloc(4096)]);
const prompts = ["Gambar bersama pengantin", "Gambar meja anda", "Gaya paling kelakar"];
const ids = { resepsi: [], akad: [], hakim: [] };
for (let i = 0; i < 14; i++) ids.resepsi.push(await G("aiman-alyana-resepsi", { type: "photo", name: names[i % names.length], message: i % 4 === 0 ? "Gambar kenangan malam ini" : "", frame: i % 3 ? "polaroid" : "themed", prompt: i < 6 ? prompts[i % 3] : "" }, scene(640, 800, i + 1)));
for (let i = 0; i < wishes.length; i++) ids.resepsi.push(await G("aiman-alyana-resepsi", { type: "message", name: names[(i + 3) % names.length], message: wishes[i], frame: tones[i % 4] }));
ids.resepsi.push(await G("aiman-alyana-resepsi", { type: "voice", name: "Tok Wan" }, webm, "v.webm", "audio/webm"));
ids.resepsi.push(await G("aiman-alyana-resepsi", { type: "video", name: "Abang Zul", message: "Selamat pengantin baru!", captions: "Selamat pengantin baru Aiman dan Alyana, semoga bahagia." }, mp4, "v.mp4", "video/mp4"));
for (let i = 0; i < 2; i++) await OWNER(evRes.id, { type: "photo", name: "Aiman & Alyana", message: i ? "Hari pertunangan kami" : "Kali pertama kami berjumpa", frame: "polaroid", source: "couple" }, scene(640, 800, i + 120));
for (let i = 0; i < 5; i++) ids.akad.push(await G("aiman-alyana-akad", { type: "photo", name: names[i + 4], frame: "songket" }, scene(640, 800, i + 30)));
ids.akad.push(await G("aiman-alyana-akad", { type: "message", name: "Pak Su", message: "Alhamdulillah, selamat menempuh alam rumah tangga.", frame: "cream" }));
for (let i = 0; i < 10; i++) ids.hakim.push(await G("hakim-sarah", { type: "photo", name: names[i], frame: "polaroid" }, scene(640, 800, i + 50))); // the free package's 10-photo limit
for (let i = 0; i < 3; i++) await G("farid-nadia", { type: "photo", name: names[i], frame: "polaroid" }, scene(640, 800, i + 70)).catch(() => OWNER(evC.id, { type: "photo", name: names[i], frame: "polaroid" }, scene(640, 800, i + 70)));
// back to the couple's real modes, then a few sends that wait for them
await C("PATCH", `/api/events/${evRes.id}`, { settings: { autoApprove: "text" } });
await C("PATCH", `/api/events/${evB.id}`, { settings: { autoApprove: "off" } });
const pend = [];
for (let i = 0; i < 4; i++) pend.push(await G("aiman-alyana-resepsi", { type: "photo", name: names[(i + 8) % names.length], message: i === 1 ? "Kami berdua di meja 5" : "", frame: "polaroid" }, scene(640, 800, i + 90)));
await G("hakim-sarah", { type: "message", name: "Kak Long", message: "Semoga bahagia!", frame: "cream" });
const rej = await G("aiman-alyana-resepsi", { type: "photo", name: "Tetamu", frame: "polaroid" }, scene(640, 800, 99));
await C("POST", `/api/events/${evRes.id}/memories/status`, { ids: [rej], status: "rejected" });
// spread the arrival times over the last five hours so the report's hour chart and "just now" labels look like a real evening
sql("UPDATE memories SET created_at = created_at - (abs(random()) % 18000000) WHERE source != 'couple'");

// reactions and comments on the resepsi wall
const emojis = ["❤️", "😂", "🤲", "😍", "🔥", "🥹", "👏"];
let n = 0;
for (const mid of ids.resepsi.slice(0, 12)) for (let k = 0; k < (n % 5) + 1; k++) await fetch(`${BASE}/api/e/aiman-alyana-resepsi/memories/${mid}/reaction`, { method: "PUT", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ deviceId: `dev-${n}-${k}-ui-audit`, emoji: emojis[(n + k) % 7] }) }), n += k === 0 ? 1 : 0;
for (const [mi, who, text] of [[0, "Kak Ain", "Cantiknya! Mak Long pun nampak muda."], [0, "Haziq", "Tangkapan terbaik malam ini 👏"], [2, "Mira", "Kami pun ada kat situ!"]]) await fetch(`${BASE}/api/e/aiman-alyana-resepsi/memories/${ids.resepsi[mi]}/comments`, { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ name: who, text, clientId: `ui-audit-c-${mi}-${who}-abcdefgh` }) });

state.ids = ids; state.pending = pend;
writeFileSync(STATE, JSON.stringify(state, null, 2));
console.log("seeded:", Object.keys(state).join(", "));
