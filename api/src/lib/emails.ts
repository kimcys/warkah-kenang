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
const SERIF = "Georgia,'Times New Roman',Times,serif";
const SANS = "Arial,Helvetica,sans-serif";

/**
 * The letterhead every email shares: a maroon band with the wax seal and the Warkah script wordmark, a gold rule, the message on white paper in a
 * formal serif, and a signed footer. Built with tables and inline styles because that is what mail programs render reliably. The pictures have
 * alt text, so the message reads the same with images switched off.
 */
function layout(preheader: string, body: string, origin = BRAND_ORIGIN): string {
  const base = origin.replace(/\/$/, "");
  return (
    `<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Warkah Kenang</title></head>` +
    `<body style="margin:0;padding:0;background:#EFE7DA">` +
    `<span style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(preheader)}</span>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EFE7DA"><tr><td align="center" style="padding:32px 12px">` +
    `<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;background:#FFFFFF;border:1px solid #E0D4C0">` +
    // letterhead
    `<tr><td align="center" bgcolor="#6B2119" style="background:#6B2119;padding:30px 24px 24px">` +
    `<img src="${base}/brand/email-seal.png" width="64" height="64" alt="" style="display:block;margin:0 auto 12px;border:0">` +
    `<img src="${base}/brand/email-wordmark.png" width="150" alt="Warkah" style="display:block;margin:0 auto;border:0;height:auto">` +
    `<div style="width:44px;height:1px;background:#B98A3E;margin:16px auto 12px;line-height:1px;font-size:1px">&nbsp;</div>` +
    `<div style="font-family:${SERIF};font-style:italic;font-size:14px;line-height:20px;color:#E6D9C5">Dinding kenangan majlis anda</div>` +
    `</td></tr>` +
    `<tr><td bgcolor="#B98A3E" style="background:#B98A3E;height:3px;line-height:3px;font-size:1px">&nbsp;</td></tr>` +
    // the letter
    `<tr><td style="padding:36px 40px 12px;font-family:${SANS};font-size:15px;line-height:24px;color:#2B1B18">${body}</td></tr>` +
    // signature and footer
    `<tr><td style="padding:8px 40px 32px;font-family:${SERIF};font-size:15px;line-height:22px;color:#2B1B18">Yang benar,<br><span style="font-style:italic;color:#6B2119">Pasukan Warkah Kenang</span></td></tr>` +
    `<tr><td bgcolor="#F7F1E7" style="background:#F7F1E7;border-top:1px solid #E0D4C0;padding:22px 40px;font-family:${SANS};font-size:12px;line-height:18px;color:#6B5A50" align="center">` +
    `<div style="font-family:${SERIF};font-size:13px;letter-spacing:2px;color:#6B2119;text-transform:uppercase;margin-bottom:8px">Warkah Kenang</div>` +
    `Pertanyaan? <a href="mailto:hello@warkah.com.my" style="color:#6B2119;text-decoration:underline">hello@warkah.com.my</a> &middot; <a href="${base}" style="color:#6B2119;text-decoration:underline">${escapeHtml(base.replace(/^https?:\/\//, ""))}</a><br>` +
    `E-mel ini dihantar secara automatik oleh Warkah Kenang. / This email was sent automatically by Warkah Kenang.` +
    `</td></tr></table></td></tr></table></body></html>`
  );
}

const rule = `<div style="height:1px;background:#E0D4C0;line-height:1px;font-size:1px;margin:24px 0">&nbsp;</div>`;
const heading = (t: string) => `<p style="margin:0 0 14px;font-family:${SERIF};font-size:22px;line-height:28px;color:#6B2119">${t}</p>`;
const para = (t: string, style = "") => `<p style="margin:0 0 14px;${style}">${t}</p>`;
const small = (t: string) => `<p style="margin:0 0 10px;font-size:13px;line-height:20px;color:#6B5A50">${t}</p>`;
const cta = (url: string, label: string, primary: boolean) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 16px"><tr><td align="center" ${primary ? `bgcolor="#6B2119"` : ""} style="${primary ? "background:#6B2119;" : ""}border:1px solid #6B2119">` +
  `<a href="${escapeHtml(url)}" style="display:inline-block;padding:13px 28px;font-family:${SERIF};font-size:15px;letter-spacing:.5px;text-decoration:none;color:${primary ? "#FBF6EE" : "#6B2119"}">${escapeHtml(label)}</a></td></tr></table>`;

export function otpEmail(code: string, minutes: number): Content {
  const subject = `Kod log masuk Warkah Kenang: ${code}`;
  const text =
    `Salam sejahtera,\n\n` +
    `Kami menerima permintaan log masuk ke akaun Warkah Kenang anda. Kod pengesahan anda: ${code}\nSah selama ${minutes} minit. Jangan kongsi kod ini.\n\n` +
    `Your sign-in code: ${code}\nValid for ${minutes} minutes. Do not share it.\n\n` +
    `Jika anda tidak memintanya, abaikan e-mel ini. / If you did not request this, ignore this email.\n\n` +
    `Yang benar,\nPasukan Warkah Kenang\nhello@warkah.com.my`;
  const codeBox =
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px"><tr><td align="center" bgcolor="#FBF7F0" style="background:#FBF7F0;border:1px solid #B98A3E;padding:20px 12px">` +
    `<div style="font-family:${SANS};font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#6B5A50;margin-bottom:8px">Kod pengesahan / Verification code</div>` +
    `<div style="font-family:${SERIF};font-size:38px;line-height:44px;letter-spacing:12px;font-weight:bold;color:#6B2119;padding-left:12px">${escapeHtml(code)}</div></td></tr></table>`;
  const html = layout(
    `Kod anda: ${code}`,
    heading("Kod pengesahan log masuk") +
      para("Salam sejahtera,") +
      para("Kami menerima permintaan log masuk ke akaun Warkah Kenang anda. Sila masukkan kod di bawah untuk meneruskan.") +
      codeBox +
      para(`Sah selama ${minutes} minit. Jangan kongsi kod ini dengan sesiapa, termasuk pihak yang mengaku mewakili Warkah.`) +
      small("Jika anda tidak memintanya, abaikan e-mel ini. Akaun anda kekal selamat.") +
      rule +
      `<p style="margin:0 0 8px;font-family:${SERIF};font-size:16px;color:#6B2119;font-style:italic">In English</p>` +
      para(`Your Warkah Kenang sign-in code is shown above. Valid for ${minutes} minutes. Do not share it with anyone.`, "font-size:14px;line-height:22px;") +
      small("If you did not request this, you can ignore this email. Your account remains secure.")
  );
  return { subject, text, html, tags: [{ name: "kind", value: "otp" }] };
}

export interface ExpiryReminder {
  names: string;
  eventName: string;
  /** DD.MM.YYYY, the day the wall closes. */
  closesOn: string;
  memories: number;
  dashboardUrl: string;
  /** Only for the free package: a way to keep the wall open longer. */
  upgradeUrl?: string;
}

export function expiryReminderEmail(r: ExpiryReminder): Content {
  const names = oneLine(r.names);
  const subject = `Dinding kenangan ${names} ditutup pada ${r.closesOn}`;
  const count = r.memories === 1 ? "1 kenangan" : `${r.memories} kenangan`;
  const en = r.memories === 1 ? "1 memory" : `${r.memories} memories`;
  const text =
    `Dinding kenangan ${names} (${oneLine(r.eventName)}) akan ditutup pada ${r.closesOn}.\n` +
    `Anda mempunyai ${count}. Selepas tarikh itu semuanya dipadam.\n\n` +
    `Muat turun kenangan kegemaran anda sebelum itu:\n${r.dashboardUrl}\n` +
    (r.upgradeUrl ? `\nMahu simpan lebih lama? Naik taraf pakej:\n${r.upgradeUrl}\n` : "") +
    `\n---\n` +
    `The memory wall for ${names} (${oneLine(r.eventName)}) closes on ${r.closesOn}.\n` +
    `You have ${en}. After that date everything is deleted. Download your favourites before then:\n${r.dashboardUrl}\n` +
    (r.upgradeUrl ? `Want to keep it longer? Upgrade your package:\n${r.upgradeUrl}\n` : "");
  const row = (k: string, v: string) =>
    `<tr><td style="padding:9px 14px;border-bottom:1px solid #E8DDCA;font-size:13px;color:#6B5A50;width:38%">${k}</td><td style="padding:9px 14px;border-bottom:1px solid #E8DDCA;font-size:14px;color:#2B1B18"><strong>${v}</strong></td></tr>`;
  const details =
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 18px;background:#FBF7F0;border:1px solid #E0D4C0">` +
    row("Pasangan / Couple", escapeHtml(names)) + row("Majlis / Event", escapeHtml(oneLine(r.eventName))) + row("Ditutup pada / Closes on", escapeHtml(r.closesOn)) + row("Kenangan / Memories", escapeHtml(count)) +
    `</table>`;
  const html = layout(
    `Dinding ditutup pada ${r.closesOn}. Muat turun kenangan anda.`,
    heading("Notis penutupan dinding kenangan") +
      para("Salam sejahtera,") +
      para(`Dinding kenangan anda akan ditutup pada <strong>${escapeHtml(r.closesOn)}</strong>. Anda mempunyai ${escapeHtml(count)}. Selepas tarikh itu semuanya dipadam secara kekal.`) +
      details +
      para("Sila muat turun kenangan kegemaran anda sebelum tarikh tersebut.") +
      cta(r.dashboardUrl, "Muat turun kenangan anda", true) +
      (r.upgradeUrl ? para("Jika anda mahu menyimpannya lebih lama:") + cta(r.upgradeUrl, "Naik taraf pakej", false) : "") +
      rule +
      `<p style="margin:0 0 8px;font-family:${SERIF};font-size:16px;color:#6B2119;font-style:italic">In English</p>` +
      para(`The memory wall closes on ${escapeHtml(r.closesOn)}. You have ${escapeHtml(en)}; after that date everything is deleted permanently. Please download your favourites before then.`, "font-size:14px;line-height:22px;")
  );
  return { subject, text, html, tags: [{ name: "kind", value: "expiry_reminder" }] };
}
