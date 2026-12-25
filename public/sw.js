// Service worker for the installed app (hosts and Warkah staff). Registered from the owner pages only (src/lib/pwa.js).
// It does one thing: when an owner page cannot be reached, it answers with a "no connection" page instead of the browser's error.
// It never stores or answers the app's code, /api, /media or guest pages, so nobody can be stuck on an old version and no private
// photo is kept on the device by it.
const CACHE = "kenang-offline-v1";
const SEAL = "/brand/seal-w.webp";
const OWNER = /^\/(?:app(?:\/.*)?|(?!demo\/)[^/]+\/(?:admin|standee|keepsake|report)\/?)$/;

const OFFLINE = `<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#6B2119"><title>Warkah Kenang</title><style>
body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;background:#fff;color:#141414;font:16px/1.5 "Plus Jakarta Sans",system-ui,sans-serif}
main{max-width:22rem;padding:2rem;text-align:center}h1{font-size:1.375rem;line-height:1.3;margin:1rem 0 .5rem}p{margin:0 0 1.5rem;color:#404040}
button{font:inherit;font-weight:600;min-height:48px;padding:0 1.75rem;border:0;border-radius:99px;background:#141414;color:#fff;cursor:pointer}
button:focus-visible{outline:2px solid #141414;outline-offset:3px}</style></head><body><main><img src="${SEAL}" alt="" width="72" height="72">
<h1>Tiada sambungan internet</h1><p>Sambung ke internet untuk menyemak kenangan dan mengurus majlis anda.</p><button type="button">Cuba lagi</button></main><script>
try{if(localStorage.getItem("kenang-lang")==="en"){document.documentElement.lang="en";document.querySelector("h1").textContent="No internet connection";document.querySelector("p").textContent="Connect to the internet to review memories and manage your event.";document.querySelector("button").textContent="Try again"}}catch(e){}
document.querySelector("button").onclick=function(){location.reload()};
// "online" can fire before the network works, so the page comes back only once the server really answers.
function check(){if(document.hidden)return;fetch("/app.webmanifest",{method:"HEAD",cache:"no-store"}).then(function(r){if(r.ok)location.reload()}).catch(function(){})}
addEventListener("online",check);document.addEventListener("visibilitychange",check);setInterval(check,5000);
</script></body></html>`;

self.addEventListener("install", (event) => {
  // The seal is decoration: a failed download must not stop the install.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(SEAL)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith("kenang-offline-") && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && OWNER.test(url.pathname)) {
    event.respondWith(fetch(request).catch(() => new Response(OFFLINE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })));
  } else if (url.pathname === SEAL) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(SEAL)) || Response.error()));
  }
});
