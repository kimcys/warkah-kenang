-- Push notifications for hosts and staff (api/src/lib/push.ts). One row per device that said yes.
CREATE TABLE push_subscriptions (
  endpoint    TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id  TEXT,                -- sessions.public_id: signing out on a device also stops its notifications
  p256dh      TEXT NOT NULL,
  auth        TEXT NOT NULL,
  lang        TEXT NOT NULL DEFAULT 'ms' CHECK (lang IN ('ms', 'en')),
  created_at  INTEGER NOT NULL
);
CREATE INDEX push_user ON push_subscriptions(user_id);

-- One row per event with something to tell its host. `due` = memories arrived since the last notification.
CREATE TABLE push_events (
  event_id  TEXT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  due       INTEGER NOT NULL DEFAULT 0,
  sent_at   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX push_due ON push_events(due, sent_at);
