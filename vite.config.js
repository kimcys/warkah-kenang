import { defineConfig, loadEnv } from "vite";
import { readFileSync } from "node:fs";
import { publicAssetCleanup } from "./scripts/public-asset-policy.mjs";

// Single-page app: every /<slug>/... path serves index.html (see firebase.json rewrites).
// With VITE_API=1 the new API runs next to the app: in development /api and /media are proxied to the API Worker
// (`npm run dev` in api/, port 8787 by default) so the app and the API share one origin, as they will in production.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.VITE_API_PROXY || "http://localhost:8787";
  // The API refuses writes whose Origin is not its own, and in development it is reached on another port. The proxy therefore
  // presents the target's origin, which is what the browser's own origin will be once the app and API share one host.
  const viaProxy = { target, changeOrigin: true, configure: (proxy) => proxy.on("proxyReq", (req) => { if (req.getHeader("origin")) req.setHeader("origin", target); }) };
  return {
    // Photos listed in either manifest ship; any other file in public/marketing-media is a reference copy and is dropped from the build.
    plugins:[publicAssetCleanup(Object.assign({}, ...["site-photos","occasion-photos"].map((m)=>JSON.parse(readFileSync(new URL(`./src/lib/${m}.json`,import.meta.url),"utf8")))))],
    server: { host: true, port: 5180, proxy: env.VITE_API ? {
      "/api": viaProxy, "/media": viaProxy,
      // Website photos also live in R2. A public photo host can be used for frontend-only previews.
      "/site": { target: env.VITE_SITE_PHOTOS_PROXY || target, changeOrigin: true }
    } : undefined },
    // The edge build (VITE_API=1) never carries the legacy Firebase store or its config, whatever .env holds (src/lib/store.js).
    define: env.VITE_API ? Object.fromEntries(Object.keys(env).filter((k) => k.startsWith("VITE_FIREBASE_") || k === "VITE_MEDIA_UPLOAD_URL").map((k) => [`import.meta.env.${k}`, '""'])) : {},
    build: { target: "es2020", sourcemap: false }
  };
});
