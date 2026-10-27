import type { EmailMessage } from "./email";

// The emails we send. Each returns the message without a recipient. Text first, HTML second; every value that comes from a user
// (couple names, event names) goes through escapeHtml in the HTML and oneLine in subjects.

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** A subject must be one line, whatever a user typed. */
export const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

type Content = Omit<EmailMessage, "to">;

function layout(preheader: string, body: string): string {
  return (
    `<div style="background:#F5EDE0;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#2B1B18">` +
    `<span style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</span>` +
    `<div style="max-width:480px;margin:auto;background:#FBF6EE;border-radius:14px;padding:24px;line-height:1.5">` +
    `<p style="margin:0 0 16px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#6B2119">Warkah Kenang</p>` +
    `${body}</div>` +
    `<p style="max-width:480px;margin:12px auto 0;font-size:12px;color:#7a6a63;text-align:center">E-mel ini dihantar oleh Warkah Kenang. / This email was sent by Warkah Kenang.</p></div>`
  );
}

export function otpEmail(code: string, minutes: number): Content {
  const subject = `Kod log masuk Warkah Kenang: ${code}`;
  const text =
    `Kod log masuk anda: ${code}\nSah selama ${minutes} minit. Jangan kongsi kod ini.\n\n` +
    `Your sign-in code: ${code}\nValid for ${minutes} minutes. Do not share it.\n\n` +
    `Jika anda tidak memintanya, abaikan e-mel ini. / If you did not request this, ignore this email.`;
  const html = layout(
    `Kod anda: ${code}`,
    `<p style="margin:0 0 8px">Kod log masuk anda / Your sign-in code</p>` +
      `<p style="margin:0 0 16px;font-size:32px;letter-spacing:6px;font-weight:bold">${escapeHtml(code)}</p>` +
      `<p style="margin:0 0 12px">Sah selama ${minutes} minit. Jangan kongsi kod ini.<br>Valid for ${minutes} minutes. Do not share it.</p>` +
      `<p style="margin:0;color:#7a6a63;font-size:12px">Jika anda tidak memintanya, abaikan e-mel ini. / If you did not request this, ignore this email.</p>`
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
  const button = (url: string, label: string, dark: boolean) =>
    `<p style="margin:0 0 12px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 20px;border-radius:10px;` +
    `${dark ? "background:#6B2119;color:#FBF6EE" : "border:1px solid #6B2119;color:#6B2119"};text-decoration:none">${escapeHtml(label)}</a></p>`;
  const html = layout(
    `Dinding ditutup pada ${r.closesOn}. Muat turun kenangan anda.`,
    `<h2 style="margin:0 0 8px;font-size:20px">Dinding kenangan anda akan ditutup</h2>` +
      `<p style="margin:0 0 12px">${escapeHtml(names)} · ${escapeHtml(oneLine(r.eventName))}</p>` +
      `<p style="margin:0 0 12px">Ditutup pada <strong>${escapeHtml(r.closesOn)}</strong>. Anda mempunyai ${escapeHtml(count)}. Selepas tarikh itu semuanya dipadam.</p>` +
      button(r.dashboardUrl, "Muat turun kenangan anda", true) +
      (r.upgradeUrl ? `<p style="margin:0 0 8px">Mahu simpan lebih lama?</p>${button(r.upgradeUrl, "Naik taraf pakej", false)}` : "") +
      `<p style="margin:16px 0 0;color:#7a6a63;font-size:13px">The memory wall closes on ${escapeHtml(r.closesOn)}. You have ${escapeHtml(en)}; after that date everything is deleted. Download your favourites before then.</p>`
  );
  return { subject, text, html, tags: [{ name: "kind", value: "expiry_reminder" }] };
}
