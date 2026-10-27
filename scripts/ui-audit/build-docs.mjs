// Turns manifest.json (written by capture.mjs) into the catalogue pages in docs/ui-audit: one file per area, every screenshot
// with its route, who sees it, what it shows and which state it is in. The narrative pages are written by hand.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = process.env.OUT;
const manifest = JSON.parse(readFileSync(join(OUT, "manifest.json"), "utf8"));
const AREAS = {
  public: ["10-catalogue-public.md", "Public and marketing pages", "What a visitor sees before signing up: the home page, pricing, privacy and terms. These are the only non-guest pages meant for search engines."],
  auth: ["11-catalogue-sign-in-and-first-run.md", "Sign-in and first run", "Email-code sign-in (no password), the first screen a new couple sees, validation, and the 'your event is ready' success page."],
  account: ["12-catalogue-couple-account.md", "The couple's account (/app)", "Everything a couple does outside a single event: their weddings, creating and editing, the one-link page, colours and decorations, live preview, upgrading."],
  dashboard: ["13-catalogue-event-dashboard.md", "The event dashboard (/<event>/admin)", "The five sections a couple uses on and after the day: summary, review (moderation), quiz, downloads, settings (with Live Wall and camera-frame settings)."],
  tools: ["14-catalogue-tools.md", "Tools: QR designer, report, album, Live Wall", "Printable and displayable outputs: the QR sheet designer, the shareable report, the keepsake album, and the TV Live Wall."],
  staff: ["15-catalogue-staff.md", "Warkah staff (/app/admin)", "Where Warkah staff find a wedding and activate a paid package after a manual payment."],
  english: ["16-catalogue-couple-english.md", "The couple's screens in English", "The couple's pages (account, dashboard, tools, sign-in) have a BM | EN switch. These are the English versions, with the same layouts."],
  guest: ["20-catalogue-guest.md", "The guest experience", "Always one phone-width column. From scanning the QR to sending a memory, browsing the wall and playing the quiz, plus every edge state."]
};
const order = ["public", "auth", "account", "dashboard", "tools", "staff", "english", "guest"];

const byArea = {};
for (const m of manifest) (byArea[m.area] ||= []).push(m);
const rel = (f) => f; // paths are relative to docs/ui-audit, where these pages live

for (const area of order) {
  const [file, title, intro] = AREAS[area];
  const shots = byArea[area] || [];
  // group the same screen shown on several devices
  const groups = new Map();
  for (const m of shots) (groups.get(m.id) || groups.set(m.id, []).get(m.id)).push(m);
  const lines = [`# ${title}`, "", intro, "", `${groups.size} screens, ${shots.length} screenshots. Phone = 390 px wide, laptop = 1360 px wide. Test data: invented names, placeholder pictures (soft scenes) instead of real photos. [Back to the guide](README.md).`, ""];
  lines.push("| # | Screen | Route | Shown to |", "|---|---|---|---|");
  let i = 0;
  for (const [id, list] of groups) { i++; lines.push(`| ${i} | [${list[0].title}](#${id}) | \`${list[0].route}\` | ${list[0].who} |`); }
  lines.push("");
  i = 0;
  for (const [id, list] of groups) {
    i++;
    const first = list[0];
    lines.push(`## ${i}. ${first.title}`, `<a id="${id}"></a>`, "", `- **Route:** \`${first.route}\``, `- **Shown to:** ${first.who}`);
    if (first.states) lines.push(`- **State:** ${first.states}`);
    lines.push(`- **What it shows:** ${first.desc}`, "");
    const imgs = list.sort((a, b) => ["mobile", "desktop", "print"].indexOf(a.device) - ["mobile", "desktop", "print"].indexOf(b.device));
    if (imgs.length === 1) lines.push(`![${first.title}, ${imgs[0].device}](${rel(imgs[0].file)})`);
    else lines.push("| " + imgs.map((m) => (m.device === "mobile" ? "Phone" : m.device === "desktop" ? "Laptop" : "Print")).join(" | ") + " |", "|" + imgs.map(() => "---").join("|") + "|", "| " + imgs.map((m) => `![${first.title}, ${m.device}](${rel(m.file)})`).join(" | ") + " |");
    lines.push("");
  }
  writeFileSync(join(OUT, file), lines.join("\n"));
  console.log(file, groups.size, "screens");
}
writeFileSync(join(OUT, "screens-index.json"), JSON.stringify(Object.fromEntries(order.map((a) => [a, { file: AREAS[a][0], title: AREAS[a][1], count: (byArea[a] || []).length }])), null, 1));
