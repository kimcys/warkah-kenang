declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    ASSETS?: Fetcher;
    MEDIA: R2Bucket;
    /** The private warkah-backups bucket: a copy of MEDIA under kenang/ (src/lib/backup.ts). Absent in local dev. */
    BACKUP?: R2Bucket;
    PUBLIC_ORIGIN: string;
    /** Secret mixed into one-time code hashes. Required. */
    OTP_PEPPER: string;
    /** "Continue with Google" (lib/google.ts): the OAuth client's id and secret from Google Cloud. Secrets. Without both the button is hidden. */
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
    /** Worker secret. JSON object mapping admin user IDs to individual base32 authenticator seeds. */
    ADMIN_TOTP_KEYS?: string;
    /** Resend credentials. Both are secrets; without them email fails closed unless EMAIL_MODE is "fake". */
    RESEND_API_KEY?: string;
    EMAIL_FROM?: string;
    /** Optional: where replies to our emails go (a monitored inbox). */
    EMAIL_REPLY_TO?: string;
    /** "fake" prints emails to the console. Local development only; never set on a deployed Worker. */
    EMAIL_MODE?: string;
    /** CHIP Collect secret key, from the CHIP portal (test or live: the key decides). Secret. CHIP_SECRET_KEY is the name Warkah Kad uses;
     *  CHIP_API_KEY is the older name and still read. Without a key and CHIP_BRAND_ID, checkout fails closed unless PAYMENT_MODE is "fake". */
    CHIP_SECRET_KEY?: string;
    CHIP_API_KEY?: string;
    CHIP_BRAND_ID?: string;
    /** "true" lets CHIP test-mode purchases grant packages (staging). Never set in production. */
    CHIP_ALLOW_TEST?: string;
    /** "chip-test" requires real CHIP test keys and a loopback PUBLIC_ORIGIN. "fake" is for fixtures only. Never deploy either mode. */
    PAYMENT_MODE?: string;
    /** Push notifications (lib/push.ts): the key pair from scripts/make-vapid.mjs. Secrets. Without both, notifications stay hidden. */
    VAPID_PUBLIC_KEY?: string;
    VAPID_PRIVATE_KEY?: string;
    TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
  }
}
