// What to capture, area by area. Each area is a function that receives the shared helpers.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { scene } from "./images.mjs";

const TMP = process.env.TMP_DIR;
export const sections = {};

/* ------------------------------------------------------------------ public pages: marketing, pricing, legal */
sections.public = async ({ browser, context, snap, step }) => {
  for (const device of ["mobile", "desktop"]) {
    const ctx = await context(browser, { who: "guest", device });
    const p = await ctx.newPage();
    await p.goto("/"); // marketing home
    await step("home", async () => { await p.waitForSelector(".site-hero"); await snap(p, { area: "public", id: "home", title: "Home page", route: "/", who: "public", desc: "Marketing home: hero, three steps, guest features, couple controls, pricing teaser, FAQ, final call to action, footer." }, { full: true }); });
    await step("faq", async () => { await p.locator("#soalan details").first().click(); await snap(p, { area: "public", id: "home-faq-open", title: "Home page: FAQ item open", route: "/#soalan", who: "public", desc: "An FAQ answer expanded (native details element)." }, { el: "#soalan" }); });
    await p.goto("/harga");
    await step("pricing", async () => { await p.waitForSelector(".plan-grid"); await snap(p, { area: "public", id: "pricing", title: "Pricing page", route: "/harga", who: "public", desc: "Three plan cards (Percuma, RM79 featured, RM149), comparison table, what every package includes, how to pay, FAQ." }, { full: true }); });
    await p.goto("/privasi"); await step("privacy", async () => { await p.waitForSelector(".legal h1"); await snap(p, { area: "public", id: "privacy", title: "Privacy notice", route: "/privasi", who: "public", desc: "Long-form legal text in Bahasa Malaysia (English via the BM/EN switch). Numbered sections." }, { full: true }); });
    await p.goto("/terma"); await step("terms", async () => { await p.waitForSelector(".legal h1"); await snap(p, { area: "public", id: "terms", title: "Terms of service", route: "/terma", who: "public", desc: "Terms of service, same layout as the privacy notice." }, { full: true }); });
    if (device === "mobile") {
      await p.goto("/"); await step("menu", async () => { await snap(p, { area: "public", id: "home-top", title: "Home page: top bar and hero on a phone", route: "/", who: "public", desc: "What a phone shows first: logo, only the Harga link and Log masuk, language switch." }); });
    }
    await ctx.close();
  }
  const en = await context(browser, { who: "guest", device: "mobile", lang: "en" });
  const pe = await en.newPage();
  await pe.goto("/"); await step("home en", async () => { await pe.waitForSelector(".site-hero"); await snap(pe, { area: "public", id: "home-en", title: "Home page in English", route: "/", who: "public", desc: "The BM | EN switch translates the whole page.", states: "English" }, { full: true }); });
  await en.close();
};

/* ------------------------------------------------------------------ sign-in and first-time account */
sections.auth = async ({ browser, context, snap, step, codeFor, api, STATE, BASE }) => {
  for (const device of ["mobile", "desktop"]) {
    const ctx = await context(browser, { device }); const p = await ctx.newPage();
    await p.goto("/app"); await step("signin", async () => { await p.waitForSelector(".signbody"); await snap(p, { area: "auth", id: "signin-email", title: "Couple sign-in: email step", route: "/app", who: "couple", desc: "Dark maroon screen: wordmark, title, one email field, send-code button, terms and privacy line.", states: "signed out" }); });
    await p.goto("/aiman-alyana-resepsi/admin"); await step("dash signin", async () => { await p.waitForSelector(".signbody"); await snap(p, { area: "auth", id: "dashboard-signin", title: "Dashboard sign-in", route: "/<event>/admin", who: "couple", desc: "The same sign-in, shown when a signed-out person opens an event dashboard.", states: "signed out" }); });
    await ctx.close();
  }
  // the real flow for a brand-new couple, on a phone
  const tag = Date.now().toString(36); // fresh addresses every run: an address that already owns a wedding would not show the first-run screen
  const email = `first.run.${tag}@example.com`;
  const ctx = await context(browser, { device: "mobile" }); const p = await ctx.newPage();
  await p.goto("/app"); await p.waitForSelector(".signbody");
  await step("send code", async () => {
    await p.getByPlaceholder("E-mel anda").fill(email); await p.getByRole("button", { name: "Hantar kod ke e-mel" }).click();
    await p.waitForSelector("input[placeholder='Kod 6 digit']"); await snap(p, { area: "auth", id: "signin-code", title: "Couple sign-in: code step", route: "/app", who: "couple", desc: "After the email is sent: a 6-digit code field, sign-in button, and a link to change email or ask for a new code.", states: "code sent" });
  });
  await step("wrong code", async () => { await p.getByPlaceholder("Kod 6 digit").fill("000000"); await p.getByRole("button", { name: "Log masuk" }).click(); await p.waitForSelector(".signerr:not([hidden])"); await snap(p, { area: "auth", id: "signin-wrong-code", title: "Wrong code", route: "/app", who: "couple", desc: "Error line under the buttons: code invalid or expired.", states: "error" }); });
  await step("resend too soon", async () => { await p.getByRole("button", { name: /Tukar e-mel/ }).click(); await p.getByPlaceholder("E-mel anda").fill(email); await p.getByRole("button", { name: "Hantar kod ke e-mel" }).click(); await p.waitForSelector(".signerr:not([hidden])"); await snap(p, { area: "auth", id: "signin-resend-wait", title: "Asking for a code again too soon", route: "/app", who: "couple", desc: "A second request within a minute is refused with a gentle message.", states: "error" }); });
  await step("verify", async () => {
    await p.waitForTimeout(500);
    const code = await codeFor(email);
    // the email step is showing again after the refusal; request is already satisfied by the first code, so reuse the code step
    await p.goto("/app"); await p.getByPlaceholder("E-mel anda").fill(`first.run2.${tag}@example.com`); await p.getByRole("button", { name: "Hantar kod ke e-mel" }).click(); await p.waitForSelector("input[placeholder='Kod 6 digit']");
    await p.getByPlaceholder("Kod 6 digit").fill(await codeFor(`first.run2.${tag}@example.com`)); await p.getByRole("button", { name: "Log masuk" }).click();
    await p.waitForSelector(".acct form, .acct input, .acct .field", { timeout: 8000 }).catch(() => {});
    await snap(p, { area: "auth", id: "first-run-create", title: "First screen for a new couple: create your first event", route: "/app", who: "couple", desc: "No weddings yet, so /app opens straight on the create form: two names, full names, date, venue, first event name, custom link.", states: "new account, empty" }, { full: true });
  });
  await step("validation", async () => { await p.getByRole("button", { name: "Cipta majlis" }).click(); await p.waitForTimeout(300); await snap(p, { area: "auth", id: "first-run-errors", title: "Create form with validation errors", route: "/app", who: "couple", desc: "Empty submit: each field shows its own message and a summary line sits above the button.", states: "validation errors" }, { full: true }); });
  await step("created", async () => {
    await p.getByPlaceholder("Aiman").first().fill("Danish"); await p.getByPlaceholder("Alyana").first().fill("Aisyah");
    await p.locator("input[type=date]").fill(new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10));
    await p.getByRole("button", { name: "Cipta majlis" }).click(); await p.waitForSelector("text=Majlis anda sudah sedia", { timeout: 8000 });
    await snap(p, { area: "auth", id: "event-ready", title: "Your event is ready", route: "/app", who: "couple", desc: "Success: a QR code, the guest link with a copy button, the event code, the hashtag, plan summary, and buttons to open the dashboard, print the standee, view the guest page and upgrade.", states: "just created" }, { full: true });
  });
  await ctx.close();
};

/* ------------------------------------------------------------------ the couple's account: /app */
sections.account = async ({ browser, context, snap, step, STATE, api }) => {
  const A = STATE.weddings.A, B = STATE.weddings.B;
  const png = join(TMP, "cover-upload.png"); writeFileSync(png, scene(1600, 1200, 5));
  for (const device of ["mobile", "desktop"]) {
    const ctx = await context(browser, { who: "couple", device }); const p = await ctx.newPage();
    await p.goto("/app"); await step("home", async () => { await p.waitForSelector(".evcard"); await snap(p, { area: "account", id: "my-weddings", title: "My weddings (/app)", route: "/app", who: "couple", desc: "One card per wedding: names, date, package, each event with Pautan & QR / Dashboard / Halaman tetamu, then Ubah butiran and Tambah majlis (only when a slot is free). A large create button below.", states: "3 weddings in different packages" }, { full: true }); });
    await step("wedding form", async () => { await p.getByRole("button", { name: "Cipta majlis perkahwinan baharu" }).click(); await p.waitForSelector("text=Majlis baharu"); await snap(p, { area: "account", id: "new-wedding-form", title: "Create another wedding", route: "/app (form)", who: "couple", desc: "The create form: names, full names, date, venue, first event, link.", states: "empty form" }, { full: true }); });
    await step("wedding limit", async () => {
      await p.getByPlaceholder("Aiman").first().fill("Test"); await p.getByPlaceholder("Alyana").first().fill("Limit");
      await p.locator("input[type=date]").fill(new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10));
      await p.getByRole("button", { name: "Cipta majlis" }).click(); await p.waitForTimeout(900);
      await snap(p, { area: "account", id: "new-wedding-limit", title: "Wedding limit reached", route: "/app (form)", who: "couple", desc: "After three weddings the server refuses a fourth; the message appears above the button.", states: "error: limit" }, { full: true });
    });
    await p.goto("/app"); await p.waitForSelector(".evcard");
    await step("ready", async () => { await p.getByRole("button", { name: "Pautan & QR" }).first().click(); await p.waitForSelector("text=Majlis anda sudah sedia"); await snap(p, { area: "account", id: "link-and-qr", title: "Link and QR for an event", route: "/app (Pautan & QR)", who: "couple", desc: "QR code, guest link with copy button, event code, hashtag, wall end date, package summary, and shortcuts.", states: "paid package" }, { full: true }); });
    await p.goto(`/app/edit/${A}`);
    await step("edit", async () => {
      await p.waitForSelector(".hub-url"); await p.waitForTimeout(2500);
      await snap(p, { area: "account", id: "edit-details", title: "Ubah butiran: couple, colours, preview and events", route: "/app/edit/<wedding>", who: "couple", desc: "Everything about a wedding in one page: one-link-for-all-events panel, couple details, colour sets and your own colours, page decorations, a live preview of the real guest pages, then one card per event (cover photo, name, date, time, place, hashtag, greeting, welcome-screen switch, save, view, delete).", states: "two events, paid package" }, { full: true });
    });
    if (device === "mobile") {
      const panel = (h) => p.locator("section.panel", { has: p.locator("h2", { hasText: h }) }).first();
      await step("hub", async () => snap(p, { area: "account", id: "edit-hub-link", title: "One link for all events", route: "/app/edit/<wedding>", who: "couple", desc: "The wedding-wide link with copy and open buttons.", }, { el: panel("Satu pautan") }));
      await step("couple", async () => snap(p, { area: "account", id: "edit-couple", title: "Couple details form", route: "/app/edit/<wedding>", who: "couple", desc: "Names, full names, wedding date (with a note that changing it moves the wall's end), venue, address." }, { el: panel("Pasangan") }));
      await step("colours", async () => snap(p, { area: "account", id: "edit-colours", title: "Colour sets and decorations", route: "/app/edit/<wedding>", who: "couple", desc: "Six built-in colour sets, 'Warna sendiri' (own colours), four page decorations, save button.", }, { el: panel("Warna halaman tetamu") }));
      await step("custom colours", async () => { await p.getByRole("radio", { name: /Warna sendiri/ }).click(); await snap(p, { area: "account", id: "edit-custom-colours", title: "Own colours picker", route: "/app/edit/<wedding>", who: "couple", desc: "Two colour inputs appear; a main colour too pale for cream text shows a warning.", states: "'Warna sendiri' selected" }, { el: panel("Warna halaman tetamu") }); });
      for (const [tab, label] of [["Sambutan", "welcome"], ["Halaman", "page"], ["Dinding", "wall"]]) await step("preview " + tab, async () => { await p.getByRole("button", { name: tab, exact: true }).click(); await p.waitForTimeout(1800); await snap(p, { area: "account", id: `edit-preview-${label}`, title: `Live preview: ${tab}`, route: "/app/edit/<wedding>", who: "couple", desc: `The real guest ${tab === "Sambutan" ? "welcome screen" : tab === "Halaman" ? "landing page" : "memory wall"} inside a phone frame.` }, { el: panel("Pratonton") }); });
      await step("event card", async () => snap(p, { area: "account", id: "edit-event-card", title: "Event card in the editor", route: "/app/edit/<wedding>", who: "couple", desc: "Cover photo area, name, date, time, place, hashtag, greeting, welcome-screen checkbox, save / view as guest / delete.", }, { el: p.locator("section.panel", { has: p.locator("h2", { hasText: "Majlis Akad Nikah" }) }).first() }));
      await step("crop", async () => {
        const input = p.locator("input[type=file][accept^='image/jpeg']").first();
        await input.setInputFiles(png); await p.waitForSelector(".crop-overlay"); await snap(p, { area: "account", id: "edit-cover-crop", title: "Cover photo crop", route: "/app/edit/<wedding>", who: "couple", desc: "Modal: the picture in the cover's shape; drag to move, slider to zoom, use or cancel.", states: "modal open" });
        await p.getByRole("button", { name: "Batal" }).click();
      });
    }
    await p.goto(`/app/upgrade/${B}`);
    await step("upgrade", async () => { await p.waitForSelector(".offer"); await snap(p, { area: "account", id: "upgrade", title: "Upgrade package (manual payment)", route: "/app/upgrade/<wedding>", who: "couple", desc: "Current package, then one card per package that can be bought with price (difference when upgrading) and a WhatsApp button that opens a pre-written message. A note says online payment is not open yet.", states: "free package" }, { full: true }); });
    await p.goto("/app/billing/failed?order=missing"); await step("billing", async () => { await p.waitForTimeout(1200); await snap(p, { area: "account", id: "billing-result", title: "Payment result page", route: "/app/billing/success|failed?order=<id>", who: "couple", desc: "Where an online payment provider sends the couple back; polls the order. Shown here for an unknown order (not found). Other states: confirming, paid, unfinished, failed, refunded.", states: "order not found" }); });
    await ctx.close();
  }
  // a wedding with a free event slot, to show the add-event form (admin's own wedding, upgraded)
  await step("add event", async () => {
    await api(STATE.adminCookie, "POST", `/api/admin/weddings/${STATE.weddings.D}/grant`, { package: "penuh", amountSen: 14900, note: "contoh" }).catch(() => {});
    for (const device of ["mobile", "desktop"]) {
      const ctx = await context(browser, { who: "staff", device }); const p = await ctx.newPage();
      await p.goto("/app"); await p.waitForSelector(".evcard");
      await snap(p, { area: "account", id: "my-weddings-admin", title: "My weddings as a Warkah admin", route: "/app", who: "staff", desc: "Same page; an Admin link appears next to Log keluar for staff.", states: "admin" });
      await p.getByRole("button", { name: "Tambah majlis" }).first().click(); await p.waitForSelector("text=Tambah majlis");
      await snap(p, { area: "account", id: "add-event-form", title: "Add an event", route: "/app (Tambah majlis)", who: "couple", desc: "Event name, date (each event gets its own wall period), custom link.", states: "empty form" }, { full: true });
      await ctx.close();
    }
  });
};

/* ------------------------------------------------------------------ Warkah staff: activating packages */
sections.staff = async ({ browser, context, snap, step }) => {
  for (const device of ["mobile", "desktop"]) {
    const ctx = await context(browser, { who: "staff", device }); const p = await ctx.newPage();
    await p.goto("/app/admin"); await step("list", async () => { await p.waitForSelector(".staff-results .panel, .panel"); await p.waitForTimeout(800); await snap(p, { area: "staff", id: "admin-list", title: "Staff: weddings list", route: "/app/admin", who: "staff", desc: "Search box and the latest weddings; each card shows who, package, link and the packages it can be activated to.", states: "default list" }, { full: true }); });
    await step("search", async () => { await p.getByLabel("Cari").fill("hakim"); await p.getByRole("button", { name: "Cari" }).click(); await p.waitForTimeout(900); await snap(p, { area: "staff", id: "admin-search", title: "Staff: search result", route: "/app/admin", who: "staff", desc: "Result for 'hakim': a free-package wedding with the activation form (amount received, note, activate button).", states: "search result" }, { full: true }); });
    await ctx.close();
  }
  const m = await context(browser, { who: "guest", device: "mobile" }); const g = await m.newPage();
  await g.goto("/app/admin"); await step("signed out", async () => { await g.waitForSelector(".signbody"); await snap(g, { area: "staff", id: "admin-signed-out", title: "Staff page when signed out", route: "/app/admin", who: "staff", desc: "Falls back to the sign-in screen.", states: "signed out" }); });
  await m.close();
};

/* ------------------------------------------------------------------ the couple's event dashboard */
sections.dashboard = async ({ browser, context, snap, step }) => {
  const tabs = [["Ringkasan", "summary", "Summary", "Memory counts, days left banner, four stat tiles, and shortcuts to the tools (Live Wall, QR designer, Album, Report)."], ["Semakan", "review", "Review (pending)", "Pending memories newest first with select-all, a thumbnail per row, and a sticky approve/reject bar for the selection."], ["Kuiz", "quiz", "Quiz editor", "Visual editor for the 'Guess the couple' quiz: questions, options, correct answer."], ["Muat turun", "downloads", "Downloads", "Download one photo, a ZIP of everything, the highlight video, merged voice notes, music playlist for the wall."], ["Tetapan", "settings", "Settings", "Approval mode, thank-you note, guest uploads switch, Live Wall settings, camera frames, throwback photos, sign-out."]];
  for (const device of ["mobile", "desktop"]) {
    const ctx = await context(browser, { who: "couple", device }); const p = await ctx.newPage();
    await p.goto("/aiman-alyana-resepsi/admin"); await p.waitForSelector(".adminhead"); await p.waitForTimeout(1500);
    for (const [label, id, title, desc] of tabs) await step("tab " + label, async () => { await p.locator(".atabs button", { hasText: label }).first().click(); await p.waitForTimeout(1200); await snap(p, { area: "dashboard", id, title: `Dashboard: ${title}`, route: "/<event>/admin", who: "couple", desc, states: "busy event, paid package" }, { full: true }); });
    if (device === "mobile") {
      await step("review approved", async () => { await p.locator(".atabs button", { hasText: "Semakan" }).first().click(); await p.getByRole("button", { name: /Diluluskan/ }).click(); await p.waitForTimeout(800); await snap(p, { area: "dashboard", id: "review-approved", title: "Dashboard: Review (approved)", route: "/<event>/admin", who: "couple", desc: "The approved list with a 'Sembunyi' (hide) button per row.", states: "approved tab" }, { full: true }); });
      await step("memory sheet", async () => { await p.getByRole("button", { name: /Menunggu/ }).click(); await p.locator(".rowmain").first().click(); await p.waitForTimeout(900); await snap(p, { area: "dashboard", id: "memory-sheet", title: "Memory detail with moderation", route: "/<event>/admin", who: "couple", desc: "Bottom sheet for one memory: the picture or card, who sent it, reactions and comments, and approve / reject / delete.", states: "sheet open" }); });
      await step("settings sections", async () => {
        await p.goto("/aiman-alyana-resepsi/admin"); await p.locator(".atabs button", { hasText: "Tetapan" }).click(); await p.waitForTimeout(2500);
        for (const [h, id, title, desc] of [["Kelulusan", "settings-approval", "Approval mode", "Three radio cards: everything straight to the wall, wishes only, or approve one by one."], ["Muat naik tetamu", "settings-uploads", "Guest uploads switch", "Close or reopen uploads with one button (confirm dialog)."], ["Live Wall", "settings-wall", "Live Wall settings", "Layout (single / gallery), speed, three show/hide switches, YouTube music link with live validation, open and copy-link buttons."], ["Bingkai kamera", "settings-frames", "Camera frames", "Ten frames each drawn on a stand-in photo: on/off, order arrows, default badge, own-frame upload card with guide download."], ["Imbas kembali", "settings-throwback", "Throwback photos", "Add old couple photos to the wall."]]) {
          await step(id, async () => snap(p, { area: "dashboard", id, title: `Settings: ${title}`, route: "/<event>/admin (Tetapan)", who: "couple", desc }, { el: p.locator("section.panel", { has: p.locator("h2", { hasText: h }) }).first() }));
        }
      });
    }
    await ctx.close();
  }
  // the app's own confirm dialog (it replaced the browser's)
  for (const device of ["mobile", "desktop"]) {
    const cx = await context(browser, { who: "couple", device }); const q = await cx.newPage();
    await q.goto("/aiman-alyana-resepsi/admin"); await q.waitForSelector(".adminhead"); await q.locator(".atabs button").nth(4).click(); await q.waitForTimeout(1800);
    await step("confirm", async () => { await q.getByRole("button", { name: "Tutup muat naik", exact: true }).click(); await q.waitForSelector(".confirm-box"); await snap(q, { area: "dashboard", id: "confirm-close-uploads", title: "Confirm dialog (close uploads)", route: "/<event>/admin (Tetapan)", who: "couple", desc: "The app's own confirm box, used for every destructive action (close uploads, delete an event, delete a memory, activate a package): title, plain explanation, Cancel (focused) and a red confirm button. Escape or a tap outside cancels.", states: "dialog open" }); });
    await cx.close();
  }
  // other states
  const m = await context(browser, { who: "couple", device: "mobile" }); const p = await m.newPage();
  await p.goto("/hakim-sarah/admin"); await step("free dash", async () => { await p.waitForSelector(".adminhead"); await p.waitForTimeout(1200); await snap(p, { area: "dashboard", id: "summary-free", title: "Dashboard on the free package", route: "/<event>/admin", who: "couple", desc: "Header badge says Kenang Percuma; the wall ends 3 days after the event.", states: "free package" }, { full: true }); });
  await step("free frames", async () => { await p.locator(".atabs button", { hasText: "Tetapan" }).click(); await p.waitForTimeout(2200); await snap(p, { area: "dashboard", id: "settings-frames-free", title: "Camera frames on the free package", route: "/<event>/admin (Tetapan)", who: "couple", desc: "One frame allowed: the other cards are greyed out and a note explains the limit.", states: "frame cap 1" }, { el: p.locator("section.panel", { has: p.locator("h2", { hasText: "Bingkai kamera" }) }).first() }); });
  await p.goto("/farid-nadia/admin"); await step("closed", async () => { await p.waitForSelector(".adminhead"); await p.waitForTimeout(1200); await snap(p, { area: "dashboard", id: "summary-uploads-closed", title: "Dashboard with uploads closed", route: "/<event>/admin", who: "couple", desc: "A warning banner 'Muat naik ditutup' with a link to reopen.", states: "uploads closed" }, { full: true }); });
  await step("closed settings", async () => { await p.locator(".atabs button", { hasText: "Tetapan" }).click(); await p.waitForTimeout(1500); await snap(p, { area: "dashboard", id: "settings-uploads-closed", title: "Settings: uploads closed", route: "/<event>/admin (Tetapan)", who: "couple", desc: "The switch now offers 'Buka semula muat naik'.", states: "uploads closed" }, { el: p.locator("section.panel", { has: p.locator("h2", { hasText: "Muat naik tetamu" }) }).first() }); });
  await m.close();
};

/* ------------------------------------------------------------------ tools: QR designer, report, album, live wall */
sections.tools = async ({ browser, context, snap, step, sleep }) => {
  const { execFileSync } = await import("node:child_process");
  const { writeFileSync: w, mkdirSync } = await import("node:fs");
  const base = "/aiman-alyana-resepsi";
  for (const device of ["mobile", "desktop"]) {
    const ctx = await context(browser, { who: "couple", device }); const p = await ctx.newPage();
    await p.goto(`${base}/standee`); await step("standee", async () => {
      await p.waitForSelector(".qrs-stage .qrs"); await p.waitForTimeout(800);
      await snap(p, { area: "tools", id: "qr-step1-design", title: "QR designer, step 1: pick a look", route: "/<event>/standee", who: "couple", desc: "The sheet preview, three step tabs, six looks each shown as a real mini preview, next button. Laptop: sheet on the left, controls on the right.", states: "design step" }, { full: true });
      await p.getByRole("tab", { name: /Ayat/ }).click(); await snap(p, { area: "tools", id: "qr-step2-words", title: "QR designer, step 2: the words", route: "/<event>/standee", who: "couple", desc: "Occasion line, invitation sentence, optional note, and three on/off switches (steps, hashtag, event code).", states: "words step" }, { full: true });
      await p.getByRole("tab", { name: /Semak/ }).click(); await snap(p, { area: "tools", id: "qr-step3-print", title: "QR designer, step 3: paper size and print", route: "/<event>/standee", who: "couple", desc: "Four paper sizes (A6, A5, A4, A3), print / save as PDF, QR-only PNG download, and the 'print for me' WhatsApp enquiry with a quantity.", states: "print step" }, { full: true });
    });
    if (device === "desktop") {
      await p.getByRole("tab", { name: /Reka/ }).click();
      for (const look of ["Klasik", "Marun", "Minimal", "Botani", "Songket", "Kertas"]) await step("look " + look, async () => { await p.locator(".qrs-look", { hasText: look }).click(); await snap(p, { area: "tools", id: `qr-look-${look.toLowerCase()}`, title: `QR sheet look: ${look}`, route: "/<event>/standee", who: "couple", desc: `The ${look} template at A5.` }, { el: ".qrs-stage" }); });
      await p.getByRole("tab", { name: /Semak/ }).click();
      for (const size of ["A6", "A3"]) await step("size " + size, async () => { await p.locator(".qrs-size", { hasText: size }).click(); await snap(p, { area: "tools", id: `qr-size-${size.toLowerCase()}`, title: `QR sheet at ${size}`, route: "/<event>/standee", who: "couple", desc: `Same design at ${size}: everything scales with the paper.` }, { el: ".qrs-stage" }); });
      await step("print", async () => {
        await p.locator(".qrs-size", { hasText: "A4" }).click(); await p.emulateMedia({ media: "print" });
        const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true }); const dir = process.env.TMP_DIR; w(`${dir}/standee.pdf`, pdf);
        execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "85", `${dir}/standee.pdf`, "--out", `${process.env.OUT}/screens/tools/qr-print-a4--print.jpg`], { stdio: "ignore" });
        await p.emulateMedia({ media: "screen" });
        (await import("./capture-core.mjs")).manifest.push({ area: "tools", id: "qr-print-a4", title: "QR sheet as printed (A4 PDF)", route: "/<event>/standee (print)", who: "couple", desc: "What the browser's print or save-as-PDF produces: one A4 page, no app chrome, the sheet filling the paper.", device: "print", file: "screens/tools/qr-print-a4--print.jpg" });
      });
    }
    await p.goto(`${base}/report`); await step("report", async () => { await p.waitForTimeout(2200); await snap(p, { area: "tools", id: "report", title: "Memory report", route: "/<event>/report", who: "couple", desc: "A shareable report: totals, memories by hour (bar chart), top contributors, most loved memories. Has Kongsi and Cetak buttons.", states: "busy event" }, { full: true }); });
    await p.goto(`${base}/keepsake`); await step("album", async () => { await p.waitForTimeout(2500); await snap(p, { area: "tools", id: "album", title: "Keepsake album", route: "/<event>/keepsake", who: "couple", desc: "Printable album: cover with the couple's full names, photo grid with captions, guest wishes, voice-note list. Print button.", states: "busy event" }, { full: true }); });
    await ctx.close();
  }
  // the live wall (TV): start screen, gallery, single, idle
  const tv = await context(browser, { who: "couple", device: "desktop" }); const t = await tv.newPage();
  await t.goto(`${base}/slideshow`); await step("tv start", async () => { await t.waitForSelector(".wall-start"); await snap(t, { area: "tools", id: "wall-start", title: "Live Wall start screen", route: "/<event>/slideshow", who: "couple", desc: "Full-screen start card (cover photo behind): names, date and one big 'Mula paparan' button. Needed because browsers only allow fullscreen and sound after a tap.", states: "before start" }); });
  await step("tv gallery", async () => { await t.locator(".wall-start").click(); await t.waitForTimeout(2600); await snap(t, { area: "tools", id: "wall-gallery", title: "Live Wall: gallery layout", route: "/<event>/slideshow", who: "couple", desc: "Six tiles that change one at a time; YouTube music mini-player top right; names and hashtag bottom left; QR bottom right.", states: "gallery, music on" }); });
  await step("tv idle", async () => { await t.mouse.move(50, 50); await t.waitForTimeout(3600); await snap(t, { area: "tools", id: "wall-idle", title: "Live Wall when idle", route: "/<event>/slideshow", who: "couple", desc: "After 3 seconds of no mouse movement the cursor and the top buttons hide.", states: "idle" }); });
  await tv.close();
  const tv2 = await context(browser, { who: "couple", device: "desktop" }); const t2 = await tv2.newPage();
  await t2.goto("/aiman-alyana-akad/slideshow?auto=1"); await step("tv single", async () => { await t2.waitForSelector(".slide.in", { timeout: 9000 }); await t2.waitForTimeout(1500); await snap(t2, { area: "tools", id: "wall-single", title: "Live Wall: single layout", route: "/<event>/slideshow", who: "couple", desc: "One memory at a time: the picture on one side, the words, the name and reaction pills on the other; ticker line and QR in the footer; a progress bar on top.", states: "single, auto-start" }); });
  await tv2.close();
  const mob = await context(browser, { who: "couple", device: "mobile" }); const m = await mob.newPage();
  await m.goto(`${base}/slideshow`); await step("tv mobile", async () => { await m.waitForSelector(".wall-start"); await m.locator(".wall-start").click(); await m.waitForTimeout(2500); await snap(m, { area: "tools", id: "wall-gallery", title: "Live Wall: gallery layout", route: "/<event>/slideshow", who: "couple", desc: "On a phone the gallery becomes 2 columns.", states: "gallery on a phone" }); });
  await mob.close();
};

/* ------------------------------------------------------------------ the guest experience (always the phone column) */
sections.guest = async ({ browser, context, snap, step, STATE, api }) => {
  const RES = "aiman-alyana-resepsi";
  const pic = join(TMP, "guest-photo.png"); writeFileSync(pic, scene(900, 1100, 17));
  const fresh = async (opts = {}) => { const ctx = await context(browser, { who: "guest", device: "mobile", ...opts }); const p = await ctx.newPage(); return { ctx, p }; };
  const meta = (id, title, route, desc, extra = {}) => ({ area: "guest", id, title, route, who: "guest", desc, ...extra });
  const enter = async (p) => { await p.getByRole("button", { name: /Masuk|Enter/ }).click().catch(() => {}); await p.waitForTimeout(800); };

  /* --- arriving: welcome screen, landing page, variants */
  { const { ctx, p } = await fresh(); await p.goto(`/${RES}`);
    await step("welcome", async () => { await p.waitForSelector(".welcome-screen"); await snap(p, meta("welcome-screen", "Welcome screen", "/<event>", "Optional full-screen welcome the couple switches on: cover photo, names, date, greeting, time and place, one Masuk button, language switch.", { states: "welcome screen on" })); });
    await enter(p);
    await step("landing", async () => { await p.waitForSelector(".hero"); await p.waitForTimeout(1200); await snap(p, meta("landing", "Landing page (what a scan opens)", "/<event>", "Hero (cover photo behind the names, songket band, monogram, names, date, time and place, tagline, hashtag), big Cipta Kenangan button, Lihat count, Teka Pengantin quiz button, 'memories so far' strip, credit.", { states: "busy event, themed, with cover" }), { full: true }); });
    await step("hero crop", async () => snap(p, meta("landing-hero", "Landing hero (top of the page)", "/<event>", "Just the hero block, for comparing themes.", {}), { el: ".hero" }));
    await ctx.close(); }
  { const { ctx, p } = await fresh({ device: "desktop" }); await p.goto(`/${RES}`); await enter(p);
    await step("landing desktop", async () => { await p.waitForSelector(".hero"); await p.waitForTimeout(900); await snap(p, meta("landing-on-laptop", "Guest page on a laptop", "/<event>", "Guest pages stay one phone-width column, centred, even on a wide screen.", { states: "laptop" })); });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto("/aiman-alyana-akad"); await enter(p);
    await step("akad", async () => { await p.waitForSelector(".hero"); await p.waitForTimeout(900); await snap(p, meta("landing-second-event", "Landing page of a second event", "/<event>", "Each event of a wedding has its own link, cover, time and place; the wedding's theme is shared.", { states: "event 2 of 2" }), { full: true }); });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto("/w/aiman-alyana");
    await step("hub", async () => { await p.waitForSelector(".hub-card"); await p.waitForTimeout(900); await snap(p, meta("wedding-hub", "One link for all events", "/w/<wedding>", "Wedding page listing its events with date, time and place; each card opens that event. A closed event is greyed out.", { states: "two events" }), { full: true }); });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto("/farid-nadia");
    await step("closed", async () => { await p.waitForSelector(".hero"); await p.waitForTimeout(1000); await snap(p, meta("landing-uploads-closed", "Landing page with uploads closed", "/<event>", "The main button is replaced by 'Muat naik ditutup. Anda masih boleh melihat dinding kenangan.'. Pink theme with botanical decoration.", { states: "uploads closed" }), { full: true }); });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto("/danish-aisyah-majlis");
    await step("empty", async () => { await p.waitForSelector(".hero"); await p.waitForTimeout(900); await snap(p, meta("landing-empty", "Landing page of a brand-new event", "/<event>", "No memories yet: the strip says 'Jadilah yang pertama meninggalkan kenangan.' and the count is 0.", { states: "empty event, default theme" }), { full: true }); });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto("/zul-mira");
    await step("sealed", async () => { await p.waitForTimeout(1400); await snap(p, meta("sealed", "Wall closed (expired)", "/<event>", "'Warkah ini telah dimeterai': the wall is closed and its data deleted.", { states: "expired" })); });
    await p.goto("/no-such-event"); await step("notfound", async () => { await p.waitForTimeout(1200); await snap(p, meta("not-found", "Event not found", "/<anything>", "Unknown link: message and a hint to rescan the QR or enter the code.", { states: "unknown link" })); });
    await p.goto("/join"); await step("join", async () => { await p.waitForTimeout(900); await snap(p, meta("join", "Enter an event code (/join)", "/join", "For guests who cannot scan: type the code printed on the card or the hashtag.", { states: "empty" })); });
    await step("join error", async () => { await p.locator("input").first().fill("ZZZZZZ"); await p.getByRole("button").last().click(); await p.waitForTimeout(900); await snap(p, meta("join-error", "Event code not found", "/join", "Wrong code: an inline error.", { states: "error" })); });
    await ctx.close(); }

  /* --- themes and decorations (wedding B is the free default; its look is changed, captured, then restored) */
  const cookie = STATE.coupleCookie, B = STATE.weddings.B;
  const themes = { "royal-gold": ["#6B2119", "#B98A3E", "#E0C9A0", "#F5EDE0"], lover: ["#7A1F3D", "#C2576F", "#F0C9D1", "#FBF1F2"], glasshouse: ["#1F4B4A", "#5E9C8F", "#BFDCD3", "#F1F7F5"], "enchanted-garden": ["#2F4A2B", "#8A9A4B", "#D4DDB5", "#F4F6EA"], midnight: ["#1B2A4A", "#C8A24A", "#CBD3E6", "#F3F4F8"], terracotta: ["#8A3B22", "#D08A4E", "#EBCDB4", "#FAF1EA"], custom: ["#1F3A5F", "#C9A227", "#F0DD8F", "#EFF1F5"] };
  const setTheme = (name, decoration = "minimal") => { const [ink, accent, soft, paper] = themes[name]; return api(cookie, "PATCH", `/api/weddings/${B}`, { theme: { name, ink, accent, soft, paper, layout: "framed", decoration } }); };
  for (const name of Object.keys(themes)) await step("theme " + name, async () => { await setTheme(name); const { ctx, p } = await fresh(); await p.goto("/hakim-sarah"); await p.waitForSelector(".hero"); await p.waitForTimeout(800); await snap(p, meta(`theme-${name}`, `Colour set: ${name}`, "/<event>", `Guest landing hero in the ${name} colour set.`, { states: `theme ${name}` }), { el: ".hero" }); await ctx.close(); });
  for (const deco of ["botanical", "paper", "songket"]) await step("deco " + deco, async () => { await setTheme("royal-gold", deco); const { ctx, p } = await fresh(); await p.goto("/hakim-sarah"); await p.waitForSelector(".hero"); await p.waitForTimeout(800); await snap(p, meta(`decoration-${deco}`, `Page decoration: ${deco}`, "/<event>", `Landing hero with the ${deco} decoration.`, { states: `decoration ${deco}` }), { el: ".hero" }); await ctx.close(); });
  await setTheme("royal-gold", "minimal").catch(() => {});

  /* --- choose how to share */
  { const { ctx, p } = await fresh(); await p.goto(`/${RES}/create`);
    await step("choose", async () => { await p.waitForSelector(".tiles"); await p.waitForTimeout(900); await snap(p, meta("choose", "Choose how to share", "/<event>/create", "Six tiles on a paid package: Swafoto, Muat naik, Ucapan, Nota suara, Video, Boomerang, plus the couple's photo challenge card. Photo tiles show 'Baki N gambar' when the package caps photos.", { states: "paid package" }), { full: true }); });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto("/hakim-sarah/create");
    await step("limit", async () => { await p.waitForSelector(".tiles"); await p.waitForTimeout(1200); await snap(p, meta("choose-limit", "Choose: photo limit reached", "/<event>/create", "Free package, 10 of 10 photos used: Swafoto and Muat naik are switched off with 'Had gambar telah dicapai' and a red note; wishes and voice notes still work.", { states: "photo limit" }), { full: true }); });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto("/farid-nadia/create");
    await step("closed choose", async () => { await p.waitForSelector(".tiles"); await p.waitForTimeout(1200); await snap(p, meta("choose-closed", "Choose: uploads closed", "/<event>/create", "Every tile is switched off and the note explains uploads are closed.", { states: "uploads closed" }), { full: true }); });
    await ctx.close(); }

  /* --- camera */
  { const { ctx, p } = await fresh(); await p.goto(`/${RES}/create`); await p.waitForSelector(".tiles");
    await step("camera", async () => {
      await p.getByText("Swafoto", { exact: true }).first().click(); await p.waitForSelector(".camview"); await p.waitForTimeout(2500);
      await snap(p, meta("camera", "Camera", "/<event>/create (Swafoto)", "Full-screen dark camera: the chosen frame drawn over the live view, timer and group chips, flip camera, gallery shortcut, big shutter, frame picker row. (Camera feed here is a test pattern.)", { states: "camera open, custom frame" }));
    });
    await step("camera timer", async () => { await p.locator(".camchip").first().click(); await p.waitForTimeout(500); await snap(p, meta("camera-timer", "Camera with timer on", "/<event>/create", "Tapping the timer chip cycles Off, 3s, 5s, 10s.", { states: "timer 3s" })); });
    await step("camera group", async () => { await p.locator(".camchip").nth(1).click(); await p.waitForTimeout(600); await snap(p, meta("camera-group", "Camera in group mode", "/<event>/create", "Group mode: longer timer, a hint to squeeze everyone into the frame, a spoken count.", { states: "group mode" })); });
    await step("camera frame polaroid", async () => { await p.locator(".fthumb", { hasText: "Polaroid" }).first().click(); await p.waitForTimeout(700); await snap(p, meta("camera-frame-polaroid", "Camera with the Polaroid frame", "/<event>/create", "The frame is drawn over the live view so the guest sees the result.", { states: "polaroid" })); });
    await step("camera strip", async () => { await p.locator(".fthumb", { hasText: "Strip krim" }).first().click(); await p.waitForTimeout(700); await snap(p, meta("camera-strip", "Camera in strip mode", "/<event>/create", "Strip frames take 1 to 6 photos; number buttons pick how many, small previews pick the layout for that count, and the overlay says 'Gambar 1 / 4'.", { states: "strip" })); });
    await ctx.close(); }

  /* --- upload -> frame -> compose -> sent */
  { const { ctx, p } = await fresh(); await p.goto(`/${RES}/create`); await p.waitForSelector(".tiles");
    await step("pick", async () => {
      const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.getByText("Muat naik", { exact: true }).first().click()]); await fc.setFiles(pic);
      await p.waitForSelector(".framebar.light .fthumb"); await p.waitForTimeout(1800);
      await snap(p, meta("frame-step", "Pick a frame (after choosing a photo)", "/<event>/create", "Step 1 of 2: the framed photo preview, a row of the frames the couple enabled, photo looks (Asal, Hangat, Hitam putih, Filem), stickers, 'put my name on the photo' switch.", { states: "custom frame selected" }), { full: true });
      for (const label of await p.locator(".framebar.light .fthumb span").allInnerTexts()) {
        await p.locator(".framebar.light .fthumb", { hasText: label }).click(); await p.waitForTimeout(1100);
        await snap(p, meta(`frame-${label.toLowerCase().replace(/\s+/g, "-")}`, `Frame preview: ${label}`, "/<event>/create", `The photo in the "${label}" frame.`, { states: `frame ${label}` }), { el: ".preview" });
      }
    });
    await step("look + sticker", async () => { await p.locator(".framebar.light .fthumb", { hasText: "Polaroid" }).click(); await p.getByRole("button", { name: "Hitam putih" }).click(); await p.locator(".optgroup .chips button").nth(4).click().catch(() => {}); await p.waitForTimeout(1200); await snap(p, meta("frame-step-options", "Frame step with a look and sticker chosen", "/<event>/create", "Selected chips are filled; the preview updates at once.", { states: "look + sticker" }), { full: true }); });
    await step("compose", async () => {
      await p.getByRole("button", { name: /Seterusnya/ }).click(); await p.waitForSelector("input[type=checkbox]"); await p.waitForTimeout(900);
      await snap(p, meta("compose-photo-empty", "Send screen (photo), nothing filled in", "/<event>/create", "Step 2 of 2: a tilted thumbnail of the framed photo, a message box, a name field, the consent checkbox, privacy link, and a disabled send button with a hint line.", { states: "empty, send disabled" }), { full: true });
      await p.locator("input[type=text]").first().fill("Auntie Mei"); await p.locator("textarea").first().fill("Tahniah! Semoga bahagia hingga ke syurga."); await p.locator("input[type=checkbox]").last().check(); await p.waitForTimeout(500);
      await snap(p, meta("compose-photo-ready", "Send screen (photo), ready to send", "/<event>/create", "Filled in and consented: the send button is enabled.", { states: "ready" }), { full: true });
    });
    await step("sent", async () => { await p.getByRole("button", { name: /^Hantar$/ }).click(); await p.waitForSelector("text=Terima kasih", { timeout: 9000 }); await p.waitForTimeout(1500); await snap(p, meta("sent-photo", "Thank-you screen (photo awaiting approval)", "/<event>/create", "Confirmation: thanks, a note that photos wait for the couple's approval in this event's mode, the couple's thank-you message, challenge progress badge, share to Story, save, add more, view the wall.", { states: "pending approval" }), { full: true }); });
    await ctx.close(); }

  /* --- wish card, voice, video, boomerang */
  { const { ctx, p } = await fresh(); await p.goto(`/${RES}/create`); await p.waitForSelector(".tiles");
    await step("wish", async () => {
      await p.getByText("Ucapan", { exact: true }).first().click(); await p.waitForSelector("textarea"); await p.waitForTimeout(800);
      await snap(p, meta("compose-wish-empty", "Write a wish (card)", "/<event>/create (Ucapan)", "A card preview on paper, four paper tones, a message box with counter, name, consent, disabled send.", { states: "empty" }), { full: true });
      await p.locator(".tone").nth(1).click(); await p.locator("textarea").first().fill("Selamat pengantin baru! Semoga Allah memberkati rumah tangga kalian."); await p.locator("input[type=text]").first().fill("Kak Ain"); await p.locator("input[type=checkbox]").last().check(); await p.waitForTimeout(500);
      await snap(p, meta("compose-wish-ready", "Wish card filled in (maroon paper)", "/<event>/create", "The preview card updates live; the paper tone follows the choice.", { states: "ready, maroon tone" }), { full: true });
    });
    await step("wish sent", async () => { await p.getByRole("button", { name: /Hantar ucapan/ }).click(); await p.waitForSelector("text=Terima kasih", { timeout: 9000 }); await p.waitForTimeout(1500); await snap(p, meta("sent-wish", "Thank-you screen (wish, appears at once)", "/<event>/create", "In this event's mode wishes go live immediately, so the screen says it is on the wall.", { states: "approved at once" }), { full: true }); });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto(`/${RES}/create`); await p.waitForSelector(".tiles");
    await step("voice", async () => {
      await p.getByText("Nota suara", { exact: true }).first().click(); await p.waitForSelector(".recbtn"); await p.waitForTimeout(700);
      await snap(p, meta("voice-idle", "Voice note: ready to record", "/<event>/create (Nota suara)", "Big record button, the time limit, and a hint.", { states: "idle" }));
      await p.locator(".recbtn").click(); await p.waitForTimeout(2800); await snap(p, meta("voice-recording", "Voice note: recording", "/<event>/create", "Live level bars and a running clock; tap again to stop.", { states: "recording" }));
      await p.locator(".recbtn").click(); await p.waitForTimeout(1200); await snap(p, meta("voice-review", "Voice note: listen back", "/<event>/create", "After stopping: play it back, record again, or continue.", { states: "recorded" }));
    });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto(`/${RES}/create`); await p.waitForSelector(".tiles");
    await step("video", async () => { await p.getByText("Video", { exact: true }).first().click(); await p.waitForSelector("video.cam"); await p.waitForTimeout(2200); await snap(p, meta("video-camera", "Video message camera", "/<event>/create (Video)", "Dark camera with a record button, a clock against the limit (15 s), timer, and live captions for the hard of hearing where the browser supports it.", { states: "video camera" })); });
    await p.goto(`/${RES}/create`); await p.waitForSelector(".tiles");
    await step("boomerang", async () => { await p.getByText("Boomerang", { exact: true }).first().click(); await p.waitForSelector("video.cam"); await p.waitForTimeout(2200); await snap(p, meta("boomerang-camera", "Boomerang camera", "/<event>/create (Boomerang)", "Tap to record about 1.5 seconds that loops back and forth. Full package only.", { states: "boomerang" })); });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto(`/${RES}/create`); await p.waitForSelector(".tiles");
    await step("offline", async () => {
      await p.getByText("Ucapan", { exact: true }).first().click(); await p.waitForSelector("textarea");
      await p.locator("textarea").first().fill("Ucapan ini tidak sempat dihantar."); await p.locator("input[type=text]").first().fill("Mira"); await p.locator("input[type=checkbox]").last().check();
      await ctx.setOffline(true); await p.getByRole("button", { name: /Hantar ucapan/ }).click(); await p.waitForTimeout(1500);
      await snap(p, meta("send-offline", "Sending without internet", "/<event>/create", "A brief message says there is no connection and the send button works again (not locked), so the guest can retry; a retry never creates a duplicate.", { states: "offline error toast" }));
      await ctx.setOffline(false);
    });
    await ctx.close(); }

  /* --- the wall */
  { const { ctx, p } = await fresh(); await p.goto(`/${RES}/wall`);
    await step("wall", async () => { await p.waitForSelector(".wall"); await p.waitForTimeout(2200); await snap(p, meta("wall", "Memory wall", "/<event>/wall", "Header with back/language/slideshow, tabs with counts, a masonry of photo cards, wish cards (four paper tones), voice and video cards, reaction pills. New memories show a 'Baru!' badge.", { states: "busy event" }), { full: true }); });
    const tabs = await p.locator(".tabs button").allInnerTexts().catch(() => []);
    for (const [i, label] of tabs.entries()) if (i > 0) await step("tab " + label, async () => { await p.locator(".tabs button").nth(i).click(); await p.waitForTimeout(900); await snap(p, meta(`wall-tab-${i}`, `Wall tab: ${label.replace(/\s+/g, " ")}`, "/<event>/wall", "A filtered view of the wall.", { states: `tab ${label}` })); });
    await p.locator(".tabs button").first().click().catch(() => {});
    await step("open card", async () => { await p.locator(".wall img").first().click(); await p.waitForTimeout(1200); await snap(p, meta("wall-memory-sheet", "Memory opened (reactions and comments)", "/<event>/wall", "Bottom sheet: the memory large, the seven reactions, existing comments, a name + comment form, and Simpan.", { states: "sheet open" })); });
    await ctx.close(); }
  { const { ctx, p } = await fresh(); await p.goto("/danish-aisyah-majlis/wall");
    await step("wall empty", async () => { await p.waitForTimeout(1500); await snap(p, meta("wall-empty", "Memory wall with nothing yet", "/<event>/wall", "Empty state text inviting the first memory.", { states: "empty" })); });
    await ctx.close(); }

  /* --- quiz */
  { const { ctx, p } = await fresh(); await p.goto(`/${RES}/quiz`);
    await step("quiz", async () => {
      await p.waitForTimeout(1200); await snap(p, meta("quiz-question", "Couple quiz: a question", "/<event>/quiz", "Progress, the question, 2 to 4 answer buttons.", { states: "question 1" }));
      await p.locator(".opt").first().click({ timeout: 4000 }); await p.waitForTimeout(900); await snap(p, meta("quiz-answered", "Couple quiz: after answering", "/<event>/quiz", "The right answer is marked, a wrong choice is marked too, then a next button.", { states: "answered" }));
      const next = () => p.locator(".bottom .btn.primary:not([hidden])").first().click({ timeout: 4000 });
      for (let i = 0; i < 2; i++) { await next(); await p.waitForTimeout(500); await p.locator(".opt").first().click({ timeout: 4000 }); await p.waitForTimeout(500); }
      await next(); await p.waitForTimeout(1100);
      await snap(p, meta("quiz-result", "Couple quiz: result", "/<event>/quiz", "Score with a short message and a link back.", { states: "result" }));
    });
    await ctx.close(); }

  /* --- English and large text */
  { const { ctx, p } = await fresh({ lang: "en" }); await p.goto(`/${RES}`); await enter(p);
    await step("en landing", async () => { await p.waitForSelector(".hero"); await p.waitForTimeout(900); await snap(p, meta("landing-en", "Landing page in English", "/<event>", "The BM | EN switch on every guest page; the couple's own words (greeting, names) are not translated.", { states: "English" }), { full: true }); });
    await p.goto(`/${RES}/create`); await step("en choose", async () => { await p.waitForSelector(".tiles"); await p.waitForTimeout(900); await snap(p, meta("choose-en", "Choose how to share, English", "/<event>/create", "English labels.", { states: "English" }), { full: true }); });
    await ctx.close(); }
  { const { ctx, p } = await fresh({ large: true }); await p.goto(`/${RES}`); await enter(p);
    await step("large", async () => { await p.waitForSelector(".hero"); await p.waitForTimeout(900); await snap(p, meta("landing-large-text", "Landing page with large text (A+)", "/<event>", "The A+ switch raises the root size to 125% for older guests; layout must not break.", { states: "large text" }), { full: true }); });
    await p.goto(`/${RES}/wall`); await step("large wall", async () => { await p.waitForSelector(".wall"); await p.waitForTimeout(1800); await snap(p, meta("wall-large-text", "Wall with large text", "/<event>/wall", "Large text on the wall.", { states: "large text" })); });
    await ctx.close(); }
};


/* ------------------------------------------------------------------ the couple's screens in English */
sections.english = async ({ browser, context, snap, step }) => {
  const A = (await import("node:fs")).readFileSync(process.env.STATE, "utf8");
  const W = JSON.parse(A).weddings;
  const meta = (id, title, route, desc, extra = {}) => ({ area: "english", id, title, route, who: "couple", desc, states: "English", ...extra });
  for (const device of ["mobile", "desktop"]) {
    const ctx = await context(browser, { who: "couple", device, lang: "en" }); const p = await ctx.newPage();
    await p.goto("/app"); await step("my weddings", async () => { await p.waitForSelector(".evcard"); await snap(p, meta("my-weddings-en", "My weddings in English", "/app", "The couple's pages have a BM | EN text switch in the header; the choice is kept on that device and the page reloads.")); });
    if (device === "mobile") {
      await p.goto(`/app/edit/${W.A}`); await step("editor", async () => { await p.waitForSelector(".hub-url"); await p.waitForTimeout(2500); await snap(p, meta("edit-en", "Editor in English", "/app/edit/<wedding>", "Same editor, English labels, hints and buttons."), { full: true }); });
      await p.goto(`/app/upgrade/${W.B}`); await step("upgrade", async () => { await p.waitForSelector(".offer"); await snap(p, meta("upgrade-en", "Upgrade page in English", "/app/upgrade/<wedding>", "Offers and the manual-payment note in English; the WhatsApp message to Warkah stays Malay."), { full: true }); });
    }
    await p.goto("/aiman-alyana-resepsi/admin"); await step("dashboard", async () => {
      await p.waitForSelector(".adminhead"); await p.waitForTimeout(1500);
      const tabs = [["summary", "Dashboard summary"], ["review", "Review queue"], ["quiz", "Quiz editor"], ["downloads", "Downloads"], ["settings", "Settings"]];
      for (const [i, [id, title]] of tabs.entries()) { await p.locator(".atabs button").nth(i).click(); await p.waitForTimeout(1500); if (device === "desktop" && !["summary", "settings"].includes(id)) continue; await snap(p, meta(`dashboard-${id}-en`, `${title} in English`, "/<event>/admin", `The ${title.toLowerCase()} tab with English text.`), { full: true }); }
    });
    if (device === "mobile") {
      await p.goto("/aiman-alyana-resepsi/standee"); await step("qr", async () => { await p.waitForSelector(".qrs-stage .qrs"); await p.waitForTimeout(800); await snap(p, meta("qr-designer-en", "QR designer in English", "/<event>/standee", "The designer's own interface is English; the printed sheet keeps its Malay wording on purpose, because the couple prints it for their guests in Malaysia."), { full: true }); });
      await p.goto("/aiman-alyana-resepsi/report"); await step("report", async () => { await p.waitForTimeout(2200); await snap(p, meta("report-en", "Memory report in English", "/<event>/report", "The shareable report in English (dates use the English locale)."), { full: true }); });
    }
    await ctx.close();
  }
  const anon = await context(browser, { who: "guest", device: "mobile", lang: "en" }); const g = await anon.newPage();
  await g.goto("/app"); await step("sign-in", async () => { await g.waitForSelector(".signbody"); await snap(g, meta("signin-en", "Sign-in in English", "/app", "The sign-in screen with its own BM | EN switch top right.", { who: "couple" })); });
  await anon.close();
};
