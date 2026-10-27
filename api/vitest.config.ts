import { defineConfig } from "vitest/config";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";

export default defineConfig(async () => {
  const migrations = await readD1Migrations("./migrations");
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: "./wrangler.toml" },
        // Tests must not depend on a developer's local .dev.vars (which the README tells everyone to create, with the fake email and
        // payment modes on). Blank every optional secret and mode, so "fails closed without credentials" is tested for real.
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations, OTP_PEPPER: "test-pepper", CONTACT_WHATSAPP: "60100000000",
            EMAIL_MODE: "", PAYMENT_MODE: "", RESEND_API_KEY: "", EMAIL_FROM: "", CHIP_API_KEY: "", CHIP_BRAND_ID: "", CHIP_ALLOW_TEST: ""
          }
        }
      })
    ],
    test: { setupFiles: ["./test/apply-migrations.ts"] }
  };
});
