import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const source = await readFile(new URL("public/sw.js", root), "utf8");

function worker(fetch) {
  const on = {};
  const self = { location: new URL("https://kenang.test/sw.js"), addEventListener: (name, fn) => { on[name] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  vm.runInNewContext(source, { self, URL, Response, fetch, caches: { match: async () => new Response("seal") } });
  return (path, { mode = "navigate", method = "GET" } = {}) => {
    let answer = null;
    on.fetch({ request: { url: new URL(path, "https://kenang.test").href, mode, method }, respondWith: (value) => { answer = value; } });
    return answer;
  };
}

test("the service worker answers owner pages only", async () => {
  const ask = worker(async () => new Response("live"));
  for (const path of ["/app", "/app/", "/app/admin", "/app/edit/1?event=x", "/aiman-alyana/admin?tab=semakan", "/aiman-alyana/standee"]) assert.equal(await (await ask(path)).text(), "live", path);
  for (const path of ["/", "/harga", "/aiman-alyana", "/aiman-alyana/create", "/aiman-alyana/wall", "/demo/admin", "/application"]) assert.equal(ask(path), null, path);
  for (const path of ["/api/weddings", "/media/x.jpg", "/assets/index.js"]) assert.equal(ask(path, { mode: "cors" }), null, path);
  assert.equal(ask("/app", { method: "POST" }), null);
});

test("an owner page without a connection becomes the offline page", async () => {
  const res = await worker(async () => { throw new TypeError("offline"); })("/app");
  assert.equal(res.status, 503);
  assert.match(await res.text(), /Tiada sambungan internet/);
});

test("the manifest opens the account and its icons are the size they say", async () => {
  const manifest = JSON.parse(await readFile(new URL("public/app.webmanifest", root), "utf8"));
  assert.equal(manifest.start_url, "/app"); assert.equal(manifest.scope, "/"); assert.equal(manifest.display, "standalone");
  assert.ok(manifest.icons.some((i) => i.purpose === "maskable"));
  for (const { src, sizes } of manifest.icons) {
    const png = await readFile(new URL(`public${src}`, root));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
  }
});
