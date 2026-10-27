-- Fixed-window counters used by sign-in and guest endpoints. Old windows are deleted by the daily cron.
CREATE TABLE rate_limits (
  key           TEXT NOT NULL,
  window_start  INTEGER NOT NULL,
  count         INTEGER NOT NULL,
  PRIMARY KEY (key, window_start)
);
