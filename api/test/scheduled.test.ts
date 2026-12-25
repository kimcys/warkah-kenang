import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import worker from "../src/index";
import config from "../wrangler.toml?raw";

/** Runs one trigger and returns which files the backup bucket then holds. */
async function run(cron: string, time: string, bindings: Cloudflare.Env) {
  const work: Promise<unknown>[] = [];
  await worker.scheduled({ cron, scheduledTime: Date.parse(time), noRetry() {} } as ScheduledController, bindings, { waitUntil: (p: Promise<unknown>) => { work.push(p); }, passThroughOnException() {} } as unknown as ExecutionContext);
  await Promise.all(work);
}

describe("scheduled jobs", () => {
  it("uses only triggers the Worker knows: the ten-minute one must never fall through to the daily cleanup", () => {
    expect(config.match(/^crons = (.*)$/m)![1]).toBe('["0 20 * * *", "*/10 * * * *"]');
  });
  it("copies uploads once an hour and leaves expired data to the daily job", async () => {
    await env.MEDIA.put("memories/sched/a.jpg", "x");
    await env.DB.prepare("INSERT INTO otp_codes (email, code_hash, expires_at, created_at) VALUES ('sched@example.com', 'x', 1, 1)").run();
    const copied = async () => (await env.BACKUP!.list({ prefix: "kenang/" })).objects.some((o) => o.key.endsWith("memories/sched/a.jpg"));
    const old = () => env.DB.prepare("SELECT 1 FROM otp_codes WHERE email = 'sched@example.com'").first();
    await run("*/10 * * * *", "2027-01-15T08:20:00Z", env); expect(await copied()).toBe(false);
    await run("*/10 * * * *", "2027-01-15T08:10:00Z", env); expect(await copied()).toBe(true);
    expect(await old()).not.toBeNull();
    await run("0 20 * * *", "2027-01-15T20:00:00Z", env); expect(await old()).toBeNull();
  });
});
