import { env } from "cloudflare:test";
import { createApp } from "../src/index";
import type { EmailMessage } from "../src/lib/email";
import { FakeProvider } from "../src/lib/payments/fake";
import type { PaymentProvider } from "../src/lib/payments";

let seq = 0;

/** A fresh app, clock, inbox and client IP per test (D1 state is shared and the clock is frozen). */
export function harness(opts: { payments?: PaymentProvider } = {}) {
  seq++;
  const sent: EmailMessage[] = [];
  const clock = { now: 1_800_000_000_000 };
  const ip = `10.${Math.floor(seq / 62500) % 250}.${Math.floor(seq / 250) % 250}.${seq % 250}`;
  const payments = opts.payments ?? new FakeProvider();
  const app = createApp({ email: () => ({ send: async (m) => void sent.push(m) }), payments: () => payments, now: () => clock.now });

  const call = (method: string, path: string, body?: unknown, cookie?: string, extra: Record<string, string> = {}) =>
    app.request(
      `https://kenang.test${path}`,
      {
        method,
        headers: { "Content-Type": "application/json", "cf-connecting-ip": ip, ...(cookie ? { Cookie: cookie } : {}), ...extra },
        body: body === undefined ? undefined : JSON.stringify(body)
      },
      env
    );

  async function signIn(email: string): Promise<string> {
    await call("POST", "/api/auth/otp/request", { email });
    const code = sent[sent.length - 1].text.match(/\d{6}/)![0];
    const res = await call("POST", "/api/auth/otp/verify", { email, code });
    return (res.headers.get("set-cookie") ?? "").split(";")[0];
  }

  const json = async (res: Response) => (await res.json()) as any;
  return { app, call, signIn, json, clock, sent, payments };
}

export const uniq = () => Math.random().toString(36).slice(2, 8);
