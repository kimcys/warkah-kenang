#!/usr/bin/env node
// Sends ONE real email through Resend, to check your credentials before they go on the Worker.
//
//   RESEND_API_KEY=re_... EMAIL_FROM="Warkah Kenang <hello@your-domain>" npm run email:test -- you@example.com
//
// Nothing is stored and the key is never printed. Until a domain is verified in Resend, it only delivers to your own Resend
// account address; this tells you so if that is what is happening.
const { RESEND_API_KEY, EMAIL_FROM, RESEND_API_URL = "https://api.resend.com" } = process.env;
const to = process.argv[2];

if (!RESEND_API_KEY || !EMAIL_FROM || !to) {
  console.error('Usage: RESEND_API_KEY=re_... EMAIL_FROM="Name <address@your-domain>" npm run email:test -- recipient@example.com');
  process.exit(2);
}
if (/[\r\n]/.test(EMAIL_FROM + to)) {
  console.error("The sender and recipient must each be a single line.");
  process.exit(2);
}

const hint = (status, name, message) => {
  const m = String(message || "");
  if (status === 401 || /api key/i.test(m)) return "The API key is wrong, deleted or inactive. Create a key in the Resend dashboard (API Keys).";
  if (/testing emails|your own email/i.test(m)) return "Resend is in testing mode: until you verify a domain you can only send to the address of your Resend account. Verify your domain, then use an EMAIL_FROM on it.";
  if (/invalid .?to.? field|testing email address/i.test(m)) return "Resend does not accept that recipient. Use your own address, or Resend's testing address delivered@resend.dev (it accepts the message and delivers it nowhere).";
  if (/domain.*(not|isn.?t).*verified|verify.*domain|not verified/i.test(m)) return "The domain in EMAIL_FROM is not verified. In Resend add the domain, publish the DNS records it shows (SPF and DKIM), wait until it says Verified, then try again.";
  if (name === "restricted_api_key" || status === 403) return "This key is not allowed to send. Use a key with 'Sending access' (or Full access).";
  if (status === 429) return "A rate or quota limit was hit. Wait and try again; check your plan's daily and monthly limits.";
  if (status === 422 || /validation/.test(name)) return "A field was rejected. Check that EMAIL_FROM looks like address@domain or Name <address@domain>.";
  return "";
};

let res;
try {
  res = await fetch(`${RESEND_API_URL}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": `test-${Date.now()}` },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [to],
      subject: "Warkah Kenang: test e-mel / test email",
      text: "Jika anda menerima e-mel ini, penghantaran e-mel Warkah Kenang berfungsi.\nIf you received this, Warkah Kenang email delivery works.",
      tags: [{ name: "kind", value: "test" }]
    }),
    signal: AbortSignal.timeout(10000)
  });
} catch (err) {
  console.error(`Could not reach Resend (${RESEND_API_URL}): ${err.name === "TimeoutError" ? "no answer in 10 seconds" : err.message}`);
  process.exit(1);
}

const body = await res.json().catch(() => null);
if (res.ok) {
  console.log(`Sent. Resend message id: ${body?.id ?? "(none returned)"}`);
  console.log(`Check the inbox of ${to} (and spam), or find the id in the Resend dashboard under Emails.`);
  process.exit(0);
}
console.error(`Refused: HTTP ${res.status} ${body?.name ?? ""}`.trim());
if (body?.message) console.error(`Resend says: ${body.message}`);
const advice = hint(res.status, body?.name ?? "", body?.message);
if (advice) console.error(`What to do: ${advice}`);
process.exit(1);
