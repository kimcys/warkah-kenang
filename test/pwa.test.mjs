import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const source = await readFile(new URL("public/sw.js", root), "utf8");

// Node's own MessageChannel would keep the test process open.
class Channel { constructor() { this.port1 = {}; this.port2 = { postMessage: (data) => this.port1.onmessage({ data }) }; } }

function worker(fetch, clients = []) {
  const on = {};
  const self = { location: new URL("https://kenang.test/sw.js"), addEventListener: (name, fn) => { on[name] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  const shown = [], sent = [], opened = [];
  self.registration = { showNotification: async (title, options) => { shown.push({ title, ...options }); } };
  self.clients.matchAll = async () => clients.map((c) => ({ ...c, postMessage: (m, ports) => { if (m.type !== "kenang-owner") sent.push([c.url, m]); else if (!c.asleep) ports[0].postMessage(Boolean(c.owner)); }, focus: async () => {} }));
  self.clients.openWindow = async (url) => { opened.push(url); };
  vm.runInNewContext(source, { self, URL, Response, fetch, setTimeout, MessageChannel: Channel, caches: { match: async () => new Response("seal") } });
  const emit = async (name, event) => { let work; on[name]({ ...event, waitUntil: (p) => { work = p; } }); await work; };
  const ask = (path, { mode = "navigate", method = "GET" } = {}) => {
    let answer = null;
    on.fetch({ request: { url: new URL(path, "https://kenang.test").href, mode, method }, respondWith: (value) => { answer = value; } });
    return answer;
  };
  return Object.assign(ask, { emit, shown, sent, opened });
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

test("a push message is shown, even an empty one", async () => {
  const w = worker();
  await w.emit("push", { data: { json: () => ({ title: "3 kenangan menunggu kelulusan", body: "Resepsi", url: "/a-b/admin?tab=semakan", tag: "pending-1" }) } });
  await w.emit("push", { data: null });
  assert.equal(w.shown[0].title, "3 kenangan menunggu kelulusan"); assert.equal(w.shown[0].data.url, "/a-b/admin?tab=semakan");
  assert.equal(w.shown[1].title, "Warkah Kenang");
  for (const file of [w.shown[0].icon, w.shown[0].badge]) await readFile(new URL(`public${file}`, root));
});

test("a tapped notification uses an open owner page, never a guest page, and stays on this site", async () => {
  const tap = async (url, clients) => { const w = worker(undefined, clients); await w.emit("notificationclick", { notification: { close() {}, data: { url } } }); return w; };
  let w = await tap("/a-b/admin?tab=semakan", [{ url: "https://kenang.test/a-b/wall", focused: true }]);
  assert.deepEqual(w.opened, ["https://kenang.test/a-b/admin?tab=semakan"]); assert.equal(w.sent.length, 0);
  w = await tap("/a-b/admin?tab=semakan", [{ url: "https://kenang.test/", owner: true }]);
  assert.equal(w.opened.length, 0); assert.equal(w.sent[0][1].path, "/a-b/admin?tab=semakan");
  w = await tap("/a-b/admin", [{ url: "https://kenang.test/app", owner: true, asleep: true }]);
  assert.deepEqual(w.opened, ["https://kenang.test/a-b/admin"]);
  w = await tap("https://evil.test/x", []);
  assert.deepEqual(w.opened, ["https://kenang.test/app"]);
});
