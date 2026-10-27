export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

export class ResendSender implements EmailSender {
  constructor(private apiKey: string, private from: string) {}

  async send(m: EmailMessage): Promise<void> {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: this.from, to: [m.to], subject: m.subject, text: m.text, html: m.html })
    });
    if (!res.ok) throw new Error(`resend_failed_${res.status}`);
  }
}

/** Local development only: prints the email so you can copy the code. */
export class ConsoleSender implements EmailSender {
  async send(m: EmailMessage): Promise<void> {
    console.log(`[fake email] to=${m.to} subject=${m.subject}\n${m.text}`);
  }
}

/** Fails closed: a deployed Worker with no Resend credentials must not pretend to send mail. */
export function senderFromEnv(env: Cloudflare.Env): EmailSender {
  if (env.RESEND_API_KEY && env.EMAIL_FROM) return new ResendSender(env.RESEND_API_KEY, env.EMAIL_FROM);
  if (env.EMAIL_MODE === "fake") return new ConsoleSender();
  throw new Error("email_not_configured");
}

export function otpEmail(code: string, minutes: number): Omit<EmailMessage, "to"> {
  const subject = `Kod log masuk Warkah Kenang: ${code}`;
  const text =
    `Kod log masuk anda: ${code}\nSah selama ${minutes} minit. Jangan kongsi kod ini.\n\n` +
    `Your sign-in code: ${code}\nValid for ${minutes} minutes. Do not share it.\n\n` +
    `Jika anda tidak memintanya, abaikan e-mel ini. / If you did not request this, ignore this email.`;
  const html =
    `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto">` +
    `<p>Kod log masuk anda / Your sign-in code</p>` +
    `<p style="font-size:32px;letter-spacing:6px;font-weight:bold">${code}</p>` +
    `<p>Sah selama ${minutes} minit. Jangan kongsi kod ini.<br>Valid for ${minutes} minutes. Do not share it.</p>` +
    `<p style="color:#777;font-size:12px">Jika anda tidak memintanya, abaikan e-mel ini. / If you did not request this, ignore this email.</p></div>`;
  return { subject, text, html };
}
