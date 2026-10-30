-- What a guest agreed to when they sent a memory: the wording version ("2026-10:tick" for the tick on a first post, "2026-10:line" for the
-- line under Hantar) and when the server received it. Left empty for the couple's own uploads and for sends from an older app version.
ALTER TABLE memories ADD COLUMN consent_version TEXT;
ALTER TABLE memories ADD COLUMN consent_at INTEGER;
