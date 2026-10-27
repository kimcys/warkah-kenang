import { env } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsoleSender, EmailError, ResendSender, classifyResendError, parseSender, senderFromEnv } from "../src/lib/email";

afterEach(() => vi.restoreAllMocks());

const message = { to: "couple@example.com", subject: "Hello", text: "plain", html: "<p>html</p>", tags: [{ name: "kind", value: "otp" }] };

interface Call { url: string; init: RequestInit }
/** A scripted Resend: answers with the given responses in order, then repeats the last one. */
function scripted(...responses: (Response | Error | ((signal: AbortSignal) => Promise<Response>))[]) {
  const calls: Call[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const next = responses[Math.min(calls.length, responses.length) - 1];
    if (next instanceof Error) throw next;
    return typeof next === "function" ? next(init.signal as AbortSignal) : next.clone();
  }) as unknown as typeof fetch;
  return { f, calls };
}
const ok = (id = "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794") => new Response(JSON.stringify({ id }), { status: 200 });
const refused = (status: number, name: string, msg = "x") => new Response(JSON.stringify({ name, message: msg, statusCode: status }), { status });

function sender(f: typeof fetch, extra: Record<string, unknown> = {}) {
  const sleeps: number[] = [];
  const s = new ResendSender({ apiKey: "re_test_key", from: "Warkah Kenang <hello@warkah.example>", fetch: f, sleep: async (ms) => void sleeps.push(ms), ...extra });
  return { s, sleeps };
}
const bodyOf = (c: Call) => JSON.parse(c.init.body as string);
const headersOf = (c: Call) => c.init.headers as Record<string, string>;

describe("ResendSender: the request", () => {
  it("posts what Resend documents, with a bearer key and an idempotency key", async () => {
    const { f, calls } = scripted(ok());
    const { s } = sender(f);
    expect(await s.send(message)).toEqual({ id: "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794" });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    expect(calls[0].init.method).toBe("POST");
    expect(headersOf(calls[0]).Authorization).toBe("Bearer re_test_key");
    expect(headersOf(calls[0])["Content-Type"]).toBe("application/json");
    expect(headersOf(calls[0])["Idempotency-Key"]).toMatch(/^[0-9a-f-]{36}$/);
    expect(bodyOf(calls[0])).toEqual({ from: "Warkah Kenang <hello@warkah.example>", to: ["couple@example.com"], subject: "Hello", text: "plain", html: "<p>html</p>", tags: [{ name: "kind", value: "otp" }] });
  });

  it("adds reply_to only when one is configured, and tags only when given", async () => {
    const a = scripted(ok());
    await sender(a.f, { replyTo: "help@warkah.example" }).s.send({ ...message, tags: undefined });
    expect(bodyOf(a.calls[0])).toMatchObject({ reply_to: "help@warkah.example" });
    expect(bodyOf(a.calls[0])).not.toHaveProperty("tags");
    const b = scripted(ok());
    await sender(b.f).s.send(message);
    expect(bodyOf(b.calls[0])).not.toHaveProperty("reply_to");
  });

  it("uses the caller's idempotency key when given, and a different random one each time otherwise", async () => {
    const { f, calls } = scripted(ok());
    const { s } = sender(f);
    await s.send(message, { idempotencyKey: "expiry-evt-1" });
    await s.send(message);
    await s.send(message);
    expect(headersOf(calls[0])["Idempotency-Key"]).toBe("expiry-evt-1");
    expect(headersOf(calls[1])["Idempotency-Key"]).not.toBe(headersOf(calls[2])["Idempotency-Key"]);
  });

  it("returns a null id if the success answer has none, rather than failing a sent email", async () => {
    const { f } = scripted(new Response("not json", { status: 200 }));
    expect(await sender(f).s.send(message)).toEqual({ id: null });
  });
});

describe("ResendSender: errors", () => {
  it.each([
    ["a bad or inactive key", 401, "validation_error", false],
    ["testing mode or an unverified domain", 403, "validation_error", false],
    ["a restricted key", 403, "restricted_api_key", false],
    ["invalid fields", 422, "missing_required_field", false],
    ["the daily quota", 429, "daily_quota_exceeded", false],
    ["the monthly quota", 429, "monthly_quota_exceeded", false],
    ["a reused key with a different body", 409, "invalid_idempotent_request", false]
  ])("does not retry %s", async (_label, status, name, retryable) => {
    const { f, calls } = scripted(refused(status, name));
    const { s, sleeps } = sender(f);
    await expect(s.send(message)).rejects.toMatchObject({ code: name, status, retryable });
    expect(calls).toHaveLength(1);
    expect(sleeps).toEqual([]);
  });

  it.each([
    ["the per-second rate limit", 429, "rate_limit_exceeded"],
    ["a concurrent request with the same key", 409, "concurrent_idempotent_requests"],
    ["a locked resource", 409, "resource_locked"],
    ["a server error", 500, "application_error"],
    ["an unavailable service", 503, "service_unavailable"]
  ])("retries %s and succeeds, reusing the same idempotency key so it can never send twice", async (_label, status, name) => {
    const { f, calls } = scripted(refused(status, name), ok("second-try"));
    const { s, sleeps } = sender(f);
    expect(await s.send(message)).toEqual({ id: "second-try" });
    expect(calls).toHaveLength(2);
    expect(headersOf(calls[0])["Idempotency-Key"]).toBe(headersOf(calls[1])["Idempotency-Key"]);
    expect(sleeps).toEqual([300]);
  });

  it("gives up after three attempts with a growing pause, and says the failure was retryable", async () => {
    const { f, calls } = scripted(refused(503, "service_unavailable"));
    const { s, sleeps } = sender(f);
    await expect(s.send(message)).rejects.toMatchObject({ code: "service_unavailable", retryable: true });
    expect(calls).toHaveLength(3);
    expect(sleeps).toEqual([300, 600]);
  });

  it("treats a dropped connection as retryable, and an unreadable error as http_<status>", async () => {
    const { f, calls } = scripted(new TypeError("Failed to fetch"), ok());
    expect(await sender(f).s.send(message)).toEqual({ id: "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794" });
    expect(calls).toHaveLength(2);
    const bad = scripted(new Response("<html>gateway</html>", { status: 502 }));
    await expect(sender(bad.f, { retries: 0 }).s.send(message)).rejects.toMatchObject({ code: "http_502", retryable: true });
  });

  it("times out a request that never answers, instead of hanging the sign-in", async () => {
    const hang = (signal: AbortSignal) => new Promise<Response>((_res, rej) => signal.addEventListener("abort", () => rej(new DOMException("aborted", "TimeoutError"))));
    const { f, calls } = scripted(hang);
    const { s } = sender(f, { timeoutMs: 20, retries: 1 });
    const started = Date.now();
    await expect(s.send(message)).rejects.toMatchObject({ code: "network_error", retryable: true });
    expect(calls).toHaveLength(2);
    expect(Date.now() - started).toBeLessThan(1500);
  });

  it("never writes the API key, the message or the recipient to the logs", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { f } = scripted(refused(403, "validation_error", "The example.invalid domain is not verified"));
    await expect(sender(f).s.send({ ...message, text: "SECRET-CODE-482913", to: "private@example.com" })).rejects.toBeInstanceOf(EmailError);
    const out = log.mock.calls.flat().join(" ");
    expect(out).toContain("403");
    expect(out).toContain("validation_error");
    expect(out).toContain("not verified"); // what the operator needs in order to fix it
    expect(out).not.toMatch(/re_test_key|SECRET-CODE|private@example\.com|couple@example\.com/);
  });
});

describe("classifyResendError", () => {
  it("falls back to the status when the body has no name", () => {
    expect(classifyResendError(418, null)).toMatchObject({ code: "http_418", retryable: false });
    expect(classifyResendError(500, "x")).toMatchObject({ code: "http_500", retryable: true });
    expect(classifyResendError(429, {})).toMatchObject({ retryable: true }); // an unnamed rate limit is treated as the per-second one
  });
});

describe("parseSender", () => {
  it("accepts an address or a named address", () => {
    expect(parseSender("hello@warkah.example")).toBe("hello@warkah.example");
    expect(parseSender("  Warkah Kenang <hello@warkah.example> ")).toBe("Warkah Kenang <hello@warkah.example>");
  });

  it("rejects anything malformed or able to smuggle in another header", () => {
    for (const bad of ["", undefined, "not-an-address", "a@b", "Name <>", "<a@b.co>", "a@b.co\nBcc: spy@example.com", "Evil\r\n <a@b.co>", "Name <a@b.co> extra", `${"x".repeat(101)} <a@b.co>`, "two@a.co, three@b.co"]) {
      expect(parseSender(bad as string), String(bad)).toBeNull();
    }
  });
});

describe("senderFromEnv", () => {
  const bare = { ...env, RESEND_API_KEY: "", EMAIL_FROM: "", EMAIL_REPLY_TO: "", EMAIL_MODE: "" };

  it("builds a Resend sender only from a key and a valid sender address", () => {
    expect(senderFromEnv({ ...bare, RESEND_API_KEY: "re_x", EMAIL_FROM: "Warkah <hello@warkah.example>" })).toBeInstanceOf(ResendSender);
  });

  it("fails closed when the key or the address is missing or the address is invalid, even if the fake mode is off", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => senderFromEnv({ ...bare, RESEND_API_KEY: "re_x" })).toThrow("email_not_configured");
    expect(() => senderFromEnv({ ...bare, EMAIL_FROM: "hello@warkah.example" })).toThrow("email_not_configured");
    expect(() => senderFromEnv({ ...bare, RESEND_API_KEY: "re_x", EMAIL_FROM: "garbage" })).toThrow("email_not_configured");
    expect(log).toHaveBeenCalled(); // the operator is told what is wrong
  });

  it("uses the console sender only when the fake mode is exactly 'fake'", async () => {
    expect(senderFromEnv({ ...bare, EMAIL_MODE: "fake" })).toBeInstanceOf(ConsoleSender);
    expect(() => senderFromEnv({ ...bare, EMAIL_MODE: "true" })).toThrow("email_not_configured");
    vi.spyOn(console, "log").mockImplementation(() => {});
    expect(await new ConsoleSender().send(message)).toEqual({ id: null });
  });

  it("ignores an invalid reply-to rather than sending with it", async () => {
    const withBad = senderFromEnv({ ...bare, RESEND_API_KEY: "re_x", EMAIL_FROM: "hello@warkah.example", EMAIL_REPLY_TO: "bad\nBcc: x@y.co" }) as ResendSender;
    const { f, calls } = scripted(ok());
    (withBad as any).o.fetch = f;
    await withBad.send(message);
    expect(bodyOf(calls[0])).not.toHaveProperty("reply_to");
  });
});
