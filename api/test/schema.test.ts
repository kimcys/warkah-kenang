import { env } from "cloudflare:test";
import { expect, it } from "vitest";

const now = Date.now();

it("applies the migration and enforces foreign keys and checks", async () => {
  await env.DB.prepare("INSERT INTO users (id, email, created_at) VALUES ('u1', 'a@example.com', ?)").bind(now).run();
  await expect(
    env.DB.prepare("INSERT INTO users (id, email, created_at) VALUES ('u2', 'a@example.com', ?)").bind(now).run()
  ).rejects.toThrow();
  await expect(
    env.DB.prepare("INSERT INTO users (id, email, role, created_at) VALUES ('u3', 'b@example.com', 'root', ?)").bind(now).run()
  ).rejects.toThrow();
});

it("makes an order idempotency key unique", async () => {
  await env.DB.prepare("INSERT INTO users (id, email, created_at) VALUES ('u9', 'o@example.com', ?)").bind(now).run();
  await env.DB.prepare("INSERT INTO weddings (id, owner_user_id, slug, partner1, partner2, created_at) VALUES ('w1', 'u9', 'a-b', 'A', 'B', ?)").bind(now).run();
  const insert = () =>
    env.DB.prepare("INSERT INTO orders (id, wedding_id, sku, amount_sen, provider, idempotency_key, created_at) VALUES (?, 'w1', 'basic', 7900, 'chip', 'key-1', ?)");
  await insert().bind("o1", now).run();
  await expect(insert().bind("o2", now).run()).rejects.toThrow();
});
