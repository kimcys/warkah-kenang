declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    PUBLIC_ORIGIN: string;
    MEDIA: R2Bucket;
    TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
  }
}
