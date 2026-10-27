-- What an email was about (an event id for expiry reminders), so a reminder is sent once per event even if the daily job runs twice.
ALTER TABLE email_log ADD COLUMN ref TEXT;
CREATE UNIQUE INDEX email_log_once ON email_log(kind, ref) WHERE ref IS NOT NULL;
