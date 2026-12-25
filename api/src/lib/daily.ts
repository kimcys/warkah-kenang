import { cleanup } from "./cleanup";
import { senderFromEnv } from "./email";
import { sendExpiryReminders, sendRemovalReminders, sendUploadClosingReminders } from "./reminders";

/**
 * The daily job. Reminders go first, then cleanup; each is isolated so one failing cannot stop the other. Without email credentials
 * the reminders are skipped (never faked): a deployed Worker must not pretend to have told anyone.
 */
export async function runDaily(env: Cloudflare.Env, now: number) {
  let reminders: Awaited<ReturnType<typeof sendExpiryReminders>> | "skipped" = "skipped";
  try {
    reminders = await sendExpiryReminders(env, senderFromEnv(env), now);
  } catch (err) {
    console.error("reminders skipped:", (err as Error).message);
  }
  let uploadReminders: Awaited<ReturnType<typeof sendUploadClosingReminders>> | "skipped" = "skipped";
  try {
    uploadReminders = await sendUploadClosingReminders(env, senderFromEnv(env), now);
  } catch (err) {
    console.error("upload reminders skipped:", (err as Error).message);
  }
  let removalReminders: Awaited<ReturnType<typeof sendRemovalReminders>> | "skipped" = "skipped";
  try {
    removalReminders = await sendRemovalReminders(env, senderFromEnv(env), now);
  } catch (err) {
    console.error("removal reminders skipped:", (err as Error).message);
  }
  const removed = await cleanup(env, now);
  return { reminders, uploadReminders, removalReminders, removed };
}
