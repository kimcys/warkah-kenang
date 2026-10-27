-- Warkah Kenang core schema. Timestamps are milliseconds since epoch (INTEGER); ids are text (UUID/ULID).

CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE,
  name        TEXT,
  phone       TEXT,
  role        TEXT NOT NULL DEFAULT 'couple' CHECK (role IN ('couple', 'admin')),
  created_at  INTEGER NOT NULL
);

CREATE TABLE sessions (
  id_hash     TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

CREATE TABLE otp_codes (
  email       TEXT PRIMARY KEY,
  code_hash   TEXT NOT NULL,
  expires_at  INTEGER NOT NULL,
  attempts    INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);

CREATE TABLE weddings (
  id             TEXT PRIMARY KEY,
  owner_user_id  TEXT NOT NULL REFERENCES users(id),
  slug           TEXT NOT NULL UNIQUE,
  partner1       TEXT NOT NULL,
  partner2       TEXT NOT NULL,
  wedding_date   TEXT,
  venue          TEXT,
  address        TEXT,
  theme_json     TEXT NOT NULL DEFAULT '{}',
  created_at     INTEGER NOT NULL
);
CREATE INDEX weddings_owner ON weddings(owner_user_id);

CREATE TABLE events (
  id                 TEXT PRIMARY KEY,
  wedding_id         TEXT NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  slug               TEXT NOT NULL UNIQUE,
  name               TEXT NOT NULL,
  starts_at          INTEGER,
  hashtag            TEXT,
  event_code         TEXT UNIQUE,
  settings_json      TEXT NOT NULL DEFAULT '{}',
  accepting_uploads  INTEGER NOT NULL DEFAULT 1,
  deleted_at         INTEGER,
  created_at         INTEGER NOT NULL
);
CREATE INDEX events_wedding ON events(wedding_id);

-- One row per wedding. Written only by billing code or an admin, never from a client request.
CREATE TABLE entitlements (
  wedding_id    TEXT PRIMARY KEY REFERENCES weddings(id) ON DELETE CASCADE,
  package       TEXT NOT NULL,
  event_slots   INTEGER NOT NULL,
  photo_cap     INTEGER,            -- NULL = unlimited
  video_max_s   INTEGER NOT NULL DEFAULT 0,
  voice_max_s   INTEGER NOT NULL DEFAULT 0,
  frames_cap    INTEGER,            -- NULL = unlimited
  access_days   INTEGER NOT NULL,
  flags_json    TEXT NOT NULL DEFAULT '{}',
  expires_at    INTEGER,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE orders (
  id               TEXT PRIMARY KEY,
  wedding_id       TEXT NOT NULL REFERENCES weddings(id),
  sku              TEXT NOT NULL,
  amount_sen       INTEGER NOT NULL CHECK (amount_sen >= 0),
  currency         TEXT NOT NULL DEFAULT 'MYR',
  status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'refunded', 'expired')),
  provider         TEXT NOT NULL,
  provider_ref     TEXT,
  idempotency_key  TEXT NOT NULL UNIQUE,
  created_at       INTEGER NOT NULL,
  paid_at          INTEGER
);
CREATE INDEX orders_wedding ON orders(wedding_id);

CREATE TABLE payment_events (
  provider_event_id  TEXT PRIMARY KEY,
  order_id           TEXT REFERENCES orders(id),
  payload            TEXT NOT NULL,
  received_at        INTEGER NOT NULL,
  processed_at       INTEGER
);

CREATE TABLE memories (
  id          TEXT PRIMARY KEY,
  event_id    TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN ('photo', 'strip', 'message', 'voice', 'video', 'boomerang')),
  name        TEXT,
  message     TEXT,
  frame       TEXT,
  prompt      TEXT,
  media_key   TEXT,
  captions    TEXT,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  private     INTEGER NOT NULL DEFAULT 0,   -- couple-only blessing, never on the wall
  created_at  INTEGER NOT NULL,
  expire_at   INTEGER NOT NULL
);
CREATE INDEX memories_event_status ON memories(event_id, status, created_at);
CREATE INDEX memories_expire ON memories(expire_at);

CREATE TABLE reactions (
  memory_id  TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  device_id  TEXT NOT NULL,
  emoji      TEXT NOT NULL,
  at         INTEGER NOT NULL,
  PRIMARY KEY (memory_id, device_id)
);

CREATE TABLE comments (
  id         TEXT PRIMARY KEY,
  memory_id  TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  text       TEXT NOT NULL,
  at         INTEGER NOT NULL
);
CREATE INDEX comments_memory ON comments(memory_id, at);

CREATE TABLE email_log (
  id           TEXT PRIMARY KEY,
  user_id      TEXT REFERENCES users(id),
  kind         TEXT NOT NULL,
  provider_id  TEXT,
  sent_at      INTEGER NOT NULL
);
