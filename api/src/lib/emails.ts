import type { EmailMessage } from "./email";

// The emails we send. Each returns the message without a recipient. Text first, HTML second; every value that comes from a user
// (couple names, event names) goes through escapeHtml in the HTML and oneLine in subjects.

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** A subject must be one line, whatever a user typed. */
export const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

type Content = Omit<EmailMessage, "to">;

/** Where the brand pictures live. They are public files of the site (public/brand), so any inbox can fetch them. */
export const BRAND_ORIGIN = "https://kenang.warkah.com.my";
/** The label of the names row: "Pasangan / Couple" for a wedding, "Tuan rumah / Host" for anything else. */
const namesLabel = (kind?: string) => (!kind || kind === "wedding" ? "Pasangan / Couple" : "Tuan rumah / Host");
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const INK = "#1F1A17";
const MUTED = "#756B65";
const LINE = "#ECE7E2";
const MAROON = "#6B2119";

/**
 * The look every email shares: a plain white page, the Warkah wax seal at the top, the message in one clean sans-serif, and a quiet footer.
 * Built with tables and inline styles because that is what mail programs render reliably. The seal has alt text, so the message reads the
 * same with images switched off.
 */
function layout(preheader: string, body: string, origin = BRAND_ORIGIN): string {
  const base = origin.replace(/\/$/, "");
  return (
    `<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Warkah Kenang</title></head>` +
    `<body style="margin:0;padding:0;background:#FFFFFF">` +
    `<span style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(preheader)}</span>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFFFFF"><tr><td align="center" style="padding:40px 20px 32px">` +
    `<table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:480px">` +
    `<tr><td align="center" style="padding:0 0 32px"><img src="${base}/brand/email-seal.png" width="76" height="76" alt="Warkah" style="display:block;margin:0 auto;border:0"></td></tr>` +
    `<tr><td style="font-family:${SANS};font-size:15px;line-height:24px;color:${INK}">${body}` +
    `<p style="margin:28px 0 0;font-family:${SANS};font-size:15px;line-height:22px;color:${INK}">Yang benar,<br><span style="color:${MUTED}">Pasukan Warkah Kenang</span></p></td></tr>` +
    `<tr><td align="center" style="padding:36px 0 0"><div style="height:1px;line-height:1px;font-size:1px;background:${LINE}">&nbsp;</div></td></tr>` +
    `<tr><td align="center" style="padding:20px 0 0;font-family:${SANS};font-size:12px;line-height:19px;color:${MUTED}">` +
    `<a href="mailto:hello@warkah.com.my" style="color:${MUTED};text-decoration:underline">hello@warkah.com.my</a> &middot; <a href="${base}" style="color:${MUTED};text-decoration:underline">${escapeHtml(base.replace(/^https?:\/\//, ""))}</a><br>` +
    `E-mel ini dihantar secara automatik oleh Warkah Kenang.<br>This email was sent automatically by Warkah Kenang.` +
    `</td></tr></table></td></tr></table></body></html>`
  );
}

const rule = `<div style="height:1px;line-height:1px;font-size:1px;background:${LINE};margin:26px 0">&nbsp;</div>`;
const heading = (t: string) => `<p style="margin:0 0 18px;font-family:${SANS};font-size:21px;line-height:28px;font-weight:600;color:${INK}">${t}</p>`;
const para = (t: string, style = "") => `<p style="margin:0 0 14px;${style}">${t}</p>`;
const small = (t: string) => `<p style="margin:0 0 10px;font-size:13px;line-height:20px;color:${MUTED}">${t}</p>`;
const label = (t: string) => `<p style="margin:0 0 8px;font-size:11px;line-height:16px;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED}">${t}</p>`;
const cta = (url: string, text: string, primary: boolean) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 18px"><tr><td align="center" ${primary ? `bgcolor="${MAROON}"` : ""} style="${primary ? `background:${MAROON};` : ""}border:1px solid ${MAROON};border-radius:6px">` +
  `<a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 26px;font-family:${SANS};font-size:15px;font-weight:600;text-decoration:none;color:${primary ? "#FFFFFF" : MAROON}">${escapeHtml(text)}</a></td></tr></table>`;
/** Label and value rows, with only hairlines between them. */
const facts = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 20px;border-top:1px solid ${LINE}">` +
  rows.map(([k, v]) => `<tr><td style="padding:10px 0;border-bottom:1px solid ${LINE};font-size:13px;color:${MUTED};width:42%">${k}</td><td style="padding:10px 0;border-bottom:1px solid ${LINE};font-size:14px;color:${INK}"><strong style="font-weight:600">${v}</strong></td></tr>`).join("") +
  `</table>`;

export function otpEmail(code: string, minutes: number): Content {
  const subject = `Kod log masuk Warkah Kenang: ${code}`;
  const text =
    `Salam sejahtera,\n\n` +
    `Kami menerima permintaan log masuk ke akaun Warkah Kenang anda. Kod pengesahan anda: ${code}\nSah selama ${minutes} minit. Jangan kongsi kod ini.\n\n` +
    `Your sign-in code: ${code}\nValid for ${minutes} minutes. Do not share it.\n\n` +
    `Jika anda tidak memintanya, abaikan e-mel ini. / If you did not request this, ignore this email.\n\n` +
    `Yang benar,\nPasukan Warkah Kenang\nhello@warkah.com.my`;
  const codeBox =
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px"><tr><td align="center" style="border:1px solid ${LINE};border-radius:8px;padding:22px 12px">` +
    `<div style="font-family:${SANS};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${MUTED};margin-bottom:10px">Kod pengesahan / Verification code</div>` +
    `<div style="font-family:${SANS};font-size:36px;line-height:42px;letter-spacing:10px;font-weight:600;color:${INK};padding-left:10px">${escapeHtml(code)}</div></td></tr></table>`;
  const html = layout(
    `Kod anda: ${code}`,
    heading("Kod pengesahan log masuk") +
      para("Salam sejahtera,") +
      para("Kami menerima permintaan log masuk ke akaun Warkah Kenang anda. Sila masukkan kod di bawah untuk meneruskan.") +
      codeBox +
      para(`Sah selama ${minutes} minit. Jangan kongsi kod ini dengan sesiapa, termasuk pihak yang mengaku mewakili Warkah.`) +
      small("Jika anda tidak memintanya, abaikan e-mel ini. Akaun anda kekal selamat.") +
      rule +
      label("In English") +
      para(`Your Warkah Kenang sign-in code is shown above. Valid for ${minutes} minutes. Do not share it with anyone.`, "font-size:14px;line-height:22px;") +
      small("If you did not request this, you can ignore this email. Your account remains secure.")
  );
  return { subject, text, html, tags: [{ name: "kind", value: "otp" }] };
}

/** When in an event's life the reminder goes out: the day after the event, a week before the wall locks, or in its last days. */
export type ReminderStage = "start" | "week" | "final";

export interface ExpiryReminder {
  names: string;
  eventName: string;
  /** DD.MM.YYYY, the day the wall closes (locks for guests). */
  closesOn: string;
  /** DD.MM.YYYY, the day everything is deleted (REMOVAL_DAYS after the event); the couple can download until then. */
  removesOn: string;
  memories: number;
  dashboardUrl: string;
  /** Only for the free package: a way to keep the wall open longer. */
  upgradeUrl?: string;
  /** What is being celebrated (shared/event-kinds.ts); only changes the label of the names row. Defaults to a wedding. */
  kind?: string;
  /** Which reminder this is. Defaults to the last-days one. */
  stage?: ReminderStage;
  /** Whole days from now until the wall closes; shown in the "start" and "week" emails. */
  daysLeft?: number;
}

const unitBm = (n: number) => `${n} hari`;
const unitEn = (n: number) => (n === 1 ? "1 day" : `${n} days`);

export function expiryReminderEmail(r: ExpiryReminder): Content {
  const stage = r.stage ?? "final";
  const names = oneLine(r.names);
  const event = oneLine(r.eventName);
  const left = Math.max(1, r.daysLeft ?? 1);
  const count = r.memories === 1 ? "1 kenangan" : `${r.memories} kenangan`;
  const en = r.memories === 1 ? "1 memory" : `${r.memories} memories`;
  // Closing the wall is not deleting: say both dates, every time.
  const afterBm = `Selepas itu tetamu tidak lagi boleh membuka dinding, tetapi anda masih boleh log masuk dan memuat turun semuanya sehingga <strong>${escapeHtml(r.removesOn)}</strong>. Kemudian semua kenangan dipadam secara automatik.`;
  const afterEn = `After that guests can no longer open the wall, but you can still sign in and download everything until ${r.removesOn}. Then every memory is deleted automatically.`;

  // The words for each stage: subject, heading, one BM paragraph and one EN paragraph.
  const copy = {
    start: {
      subject: `Dinding kenangan ${names} dibuka sehingga ${r.closesOn}`,
      title: "Kenangan anda sedia untuk dimuat turun",
      preheader: `Majlis anda telah selesai. Dinding dibuka sehingga ${r.closesOn}; muat turun sebelum ${r.removesOn}.`,
      bm: `Majlis anda telah selesai dan dinding kenangan anda mempunyai ${count}. Dinding dibuka sehingga <strong>${escapeHtml(r.closesOn)}</strong> (${unitBm(left)} lagi). ${afterBm}`,
      en: `Your event is over and your memory wall has ${en}. The wall stays open until ${r.closesOn} (${unitEn(left)} left). ${afterEn}`,
      kind: "expiry_start"
    },
    week: {
      subject: `Tinggal ${unitBm(left)}: dinding kenangan ${names} ditutup pada ${r.closesOn}`,
      title: `Tinggal ${unitBm(left)} sebelum dinding ditutup`,
      preheader: `Dinding ditutup pada ${r.closesOn}. Kenangan dipadam pada ${r.removesOn}.`,
      bm: `Dinding kenangan anda akan ditutup pada <strong>${escapeHtml(r.closesOn)}</strong>, iaitu ${unitBm(left)} lagi. Anda mempunyai ${count}. ${afterBm}`,
      en: `Your memory wall closes on ${r.closesOn}, in ${unitEn(left)}. You have ${en}. ${afterEn}`,
      kind: "expiry_week"
    },
    final: {
      subject: `Dinding kenangan ${names} ditutup pada ${r.closesOn}`,
      title: "Notis penutupan dinding kenangan",
      preheader: `Dinding ditutup pada ${r.closesOn}. Muat turun kenangan anda sebelum ${r.removesOn}.`,
      bm: `Dinding kenangan anda akan ditutup pada <strong>${escapeHtml(r.closesOn)}</strong>. Anda mempunyai ${count}. ${afterBm}`,
      en: `The memory wall closes on ${r.closesOn}. You have ${en}. ${afterEn}`,
      kind: "expiry_reminder"
    }
  }[stage];

  const textBm = copy.bm.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");
  const text =
    `Dinding kenangan ${names} (${event}): ${copy.title}.\n` +
    `${textBm}\n\n` +
    `Muat turun kenangan anda sebelum ${r.removesOn}:\n${r.dashboardUrl}\n` +
    (r.upgradeUrl ? `\nMahu dinding dibuka lebih lama? Naik taraf pakej:\n${r.upgradeUrl}\n` : "") +
    `\n---\n` +
    `${copy.en}\nDownload your memories before ${r.removesOn}:\n${r.dashboardUrl}\n` +
    (r.upgradeUrl ? `Want the wall open longer? Upgrade your package:\n${r.upgradeUrl}\n` : "");
  const html = layout(
    copy.preheader,
    heading(copy.title) +
      para("Salam sejahtera,") +
      para(copy.bm) +
      facts([
        [namesLabel(r.kind), escapeHtml(names)],
        ["Majlis / Event", escapeHtml(event)],
        ["Dinding ditutup / Wall closes", escapeHtml(r.closesOn)],
        ["Dipadam pada / Deleted on", escapeHtml(r.removesOn)],
        ["Kenangan / Memories", escapeHtml(count)]
      ]) +
      cta(r.dashboardUrl, "Muat turun kenangan anda", true) +
      (r.upgradeUrl ? small("Mahu dinding dibuka lebih lama?") + cta(r.upgradeUrl, "Naik taraf pakej", false) : "") +
      rule +
      label("In English") +
      para(escapeHtml(copy.en).replace(/&#39;/g, "'"), "font-size:14px;line-height:22px;")
  );
  return { subject: copy.subject, text, html, tags: [{ name: "kind", value: copy.kind }] };
}

export interface RemovalReminder {
  names: string;
  eventName: string;
  /** DD.MM.YYYY, the day everything is deleted. */
  removesOn: string;
  /** Whole days from now until then. */
  daysLeft: number;
  memories: number;
  dashboardUrl: string;
  /** What is being celebrated; only changes the label of the names row. Defaults to a wedding. */
  kind?: string;
}

/** To the couple, a week before their event's data is removed (REMOVAL_DAYS after the event): the last call to download. Same for every package. */
export function removalReminderEmail(r: RemovalReminder): Content {
  const names = oneLine(r.names);
  const event = oneLine(r.eventName);
  const left = Math.max(1, r.daysLeft);
  const count = r.memories === 1 ? "1 kenangan" : `${r.memories} kenangan`;
  const en = r.memories === 1 ? "1 memory" : `${r.memories} memories`;
  const subject = `Kenangan ${names} dipadam pada ${r.removesOn}`;
  const bm = `Dinding kenangan untuk ${event} telah ditutup. Semua kenangan (${count}), termasuk gambar, video, nota suara, ucapan dan gambar muka depan, akan dipadam secara automatik pada ${r.removesOn}, iaitu ${unitBm(left)} lagi. Muat turun sebelum tarikh itu; fail yang telah dipadam tidak boleh dipulihkan.`;
  const enText = `The memory wall for ${event} has closed. Every memory (${en}), including photos, videos, voice notes, wishes and the cover, will be deleted automatically on ${r.removesOn}, in ${unitEn(left)}. Please download before then; deleted files cannot be recovered.`;
  const text =
    `${subject}.\n\n${bm}\n\nMuat turun kenangan anda (ZIP, nota suara, video sorotan):\n${r.dashboardUrl}\n\n---\n` +
    `${enText}\nDownload your memories (ZIP, voice notes, highlight reel):\n${r.dashboardUrl}\n`;
  const html = layout(
    `Kenangan anda dipadam pada ${r.removesOn}. Muat turun sebelum tarikh itu.`,
    heading(`Tinggal ${unitBm(left)} untuk memuat turun`) +
      para("Salam sejahtera,") +
      para(escapeHtml(bm).replace(escapeHtml(r.removesOn), `<strong>${escapeHtml(r.removesOn)}</strong>`)) +
      facts([
        [namesLabel(r.kind), escapeHtml(names)],
        ["Majlis / Event", escapeHtml(event)],
        ["Dipadam pada / Deleted on", escapeHtml(r.removesOn)],
        ["Kenangan / Memories", escapeHtml(count)]
      ]) +
      cta(r.dashboardUrl, "Muat turun kenangan anda", true) +
      rule +
      label("In English") +
      para(escapeHtml(enText), "font-size:14px;line-height:22px;")
  );
  return { subject, text, html, tags: [{ name: "kind", value: "removal_reminder" }] };
}

export interface UploadsClosing {
  names: string;
  eventName: string;
  /** DD.MM.YYYY: the last day guests can upload (it closes at midnight that night). */
  closesOn: string;
  /** DD.MM.YYYY: when the wall closes for guests. */
  keptUntil: string;
  /** DD.MM.YYYY: when everything is deleted (REMOVAL_DAYS after the event); the couple can download until then. */
  removesOn: string;
  memories: number;
  dashboardUrl: string;
  /** The page guests open from the QR code, so the couple can pass it on once more. */
  guestUrl: string;
  /** What is being celebrated; only changes the label of the names row. Defaults to a wedding. */
  kind?: string;
}

/** To the couple, the morning of the last day guests can upload: it closes tonight, and what happens to the memories after that. */
export function uploadsClosingEmail(r: UploadsClosing): Content {
  const names = oneLine(r.names);
  const event = oneLine(r.eventName);
  const count = r.memories === 1 ? "1 kenangan" : `${r.memories} kenangan`;
  const en = r.memories === 1 ? "1 memory" : `${r.memories} memories`;
  const subject = `Muat naik tetamu ${names} ditutup malam ini`;
  const bm = `Hari ini hari terakhir tetamu boleh menghantar kenangan untuk ${event}. Muat naik ditutup malam ini, 11:59 malam (${r.closesOn}). Setakat ini ada ${count}.`;
  const bm2 = `Selepas itu dinding dan kenangan anda masih boleh dilihat sehingga ${r.keptUntil}. Anda boleh memuat turun semuanya sehingga ${r.removesOn}, kemudian semua kenangan dipadam secara automatik.`;
  const en1 = `Today is the last day guests can send memories for ${event}. Uploads close tonight at 11:59 pm (${r.closesOn}). So far there are ${en}.`;
  const en2 = `After that, the wall and your memories can still be viewed until ${r.keptUntil}. You can download everything until ${r.removesOn}, then every memory is deleted automatically.`;
  const text =
    `${subject}.\n\n${bm}\n${bm2}\n\n` +
    `Hantar pautan tetamu sekali lagi jika perlu:\n${r.guestUrl}\n\nBuka dashboard anda:\n${r.dashboardUrl}\n\n---\n` +
    `${en1}\n${en2}\nGuest link (share it once more if you like):\n${r.guestUrl}\nYour dashboard:\n${r.dashboardUrl}\n`;
  const html = layout(
    `Muat naik tetamu ditutup malam ini (${r.closesOn}).`,
    heading("Muat naik tetamu ditutup malam ini") +
      para("Salam sejahtera,") +
      para(escapeHtml(bm).replace(/\(([^)]*)\)/, "(<strong>$1</strong>)")) +
      para(escapeHtml(bm2)) +
      facts([
        [namesLabel(r.kind), escapeHtml(names)],
        ["Majlis / Event", escapeHtml(event)],
        ["Muat naik ditutup / Uploads close", `${escapeHtml(r.closesOn)}, 11:59 pm`],
        ["Dinding ditutup / Wall closes", escapeHtml(r.keptUntil)],
        ["Dipadam pada / Deleted on", escapeHtml(r.removesOn)],
        ["Kenangan / Memories", escapeHtml(count)]
      ]) +
      cta(r.dashboardUrl, "Buka dashboard anda", true) +
      small(`Pautan tetamu: <a href="${escapeHtml(r.guestUrl)}" style="color:${MAROON}">${escapeHtml(r.guestUrl.replace(/^https?:\/\//, ""))}</a>`) +
      rule +
      label("In English") +
      para(`${escapeHtml(en1)} ${escapeHtml(en2)}`, "font-size:14px;line-height:22px;")
  );
  return { subject, text, html, tags: [{ name: "kind", value: "uploads_closing" }] };
}

export interface AdminNoticeContent {
  /** Short heading, also the subject. */
  title: string;
  /** One or two sentences, plain text. */
  intro: string;
  /** Label and value rows (values are escaped here). */
  rows: [string, string][];
  buttonUrl: string;
  buttonLabel: string;
  /** "admin_new_wedding" and so on, used as the mail tag. */
  kind: string;
}

/** The same look as the couples' emails, for Warkah staff: what happened, who, and a button to the admin page. */
export function adminNoticeEmail(r: AdminNoticeContent): Content {
  const title = oneLine(r.title);
  const rows = r.rows.map(([k, v]) => [k, oneLine(v)] as [string, string]);
  const text = `${title}\n\n${r.intro}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${r.buttonLabel}: ${r.buttonUrl}\n`;
  const html = layout(
    title,
    heading(escapeHtml(title)) + para(escapeHtml(r.intro)) + facts(rows.map(([k, v]) => [escapeHtml(k), escapeHtml(v)] as [string, string])) + cta(r.buttonUrl, r.buttonLabel, true) + small("Notis dalaman untuk pasukan Warkah. / Internal notice for the Warkah team.")
  );
  return { subject: title, text, html, tags: [{ name: "kind", value: r.kind }] };
}

export interface PaymentReceipt {
  names: string;
  /** The event's name; empty when the account has no event yet. */
  eventName: string;
  /** The package's name, as on the pricing page (e.g. "Warkah Premium"). */
  packageLabel: string;
  amountSen: number;
  /** DD.MM.YYYY, Malaysia time. */
  paidOn: string;
  orderId: string;
  /** The event's dashboard, or the account's list of events. */
  dashboardUrl: string;
  /** "online": confirmed by CHIP; "manual": activated by Warkah staff after a bank transfer. */
  via: "online" | "manual";
  /** What is being celebrated; only changes the label of the names row. */
  kind?: string;
  /** The customer's language, when known (it decides the subject and which half comes first). Defaults to BM. */
  lang?: "ms" | "en";
}

/** To the customer, once their package is on: what they paid for, how much and when, and the way back to their dashboard. */
export function paymentReceiptEmail(r: PaymentReceipt): Content {
  const names = oneLine(r.names);
  const event = oneLine(r.eventName);
  const pkg = oneLine(r.packageLabel);
  const amount = `RM${(r.amountSen / 100).toFixed(2)}`;
  const en = r.lang === "en";
  const bm = r.via === "online"
    ? `Terima kasih. Pembayaran ${amount} anda telah disahkan dan pakej ${pkg} kini aktif untuk ${event || names}.`
    : `Terima kasih. Pembayaran ${amount} anda telah diterima dan pasukan Warkah telah mengaktifkan pakej ${pkg} untuk ${event || names}.`;
  const english = r.via === "online"
    ? `Thank you. Your payment of ${amount} is confirmed and ${pkg} is now active for ${event || names}.`
    : `Thank you. Your payment of ${amount} was received and the Warkah team has activated ${pkg} for ${event || names}.`;
  const subject = en ? `Payment received: ${pkg} for ${names}` : `Pembayaran diterima: ${pkg} untuk ${names}`;
  const rows: [string, string][] = [
    [namesLabel(r.kind), escapeHtml(names)],
    ...(event ? [["Majlis / Event", escapeHtml(event)] as [string, string]] : []),
    ["Pakej / Package", escapeHtml(pkg)],
    ["Jumlah / Amount", escapeHtml(amount)],
    ["Tarikh / Date", escapeHtml(r.paidOn)],
    ["Rujukan / Reference", escapeHtml(r.orderId)]
  ];
  const plainRows = rows.map(([k, v]) => `${k}: ${v.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")}`).join("\n");
  const bmText = `${bm}\nBuka dashboard anda:\n${r.dashboardUrl}`;
  const enText = `${english}\nOpen your dashboard:\n${r.dashboardUrl}`;
  const text =
    `${en ? enText : bmText}\n\n${plainRows}\n\n---\n${en ? bmText : enText}\n\n` +
    `Ada soalan? / Questions? hello@warkah.com.my\n\nYang benar,\nPasukan Warkah Kenang\nhello@warkah.com.my`;
  const first = en ? english : bm, second = en ? bm : english;
  const html = layout(
    en ? `${pkg} is active. ${amount} received.` : `${pkg} kini aktif. ${amount} diterima.`,
    heading(en ? "Payment received" : "Pembayaran diterima") +
      para(en ? "Hello," : "Salam sejahtera,") +
      para(escapeHtml(first)) +
      facts(rows) +
      cta(r.dashboardUrl, en ? "Open your dashboard" : "Buka dashboard anda", true) +
      small(en ? "Questions about this payment? Reply to this email or write to hello@warkah.com.my." : "Ada soalan tentang pembayaran ini? Balas e-mel ini atau tulis kepada hello@warkah.com.my.") +
      rule +
      label(en ? "Dalam Bahasa Malaysia" : "In English") +
      para(escapeHtml(second), "font-size:14px;line-height:22px;")
  );
  return { subject, text, html, tags: [{ name: "kind", value: "payment_receipt" }] };
}
