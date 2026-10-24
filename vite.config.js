import { defineConfig } from "vite";

// Single-page app: every /<slug>/... path serves index.html (see firebase.json rewrites).
export default defineConfig({
  server: { host: true, port: 5180 },
  build: { target: "es2020", sourcemap: false }
});
