-- A phone that loses the answer to a send retries it. It marks the send with an id it makes up once; the server remembers the id,
-- so the retry gets the original back instead of creating a second memory or comment. Unique per event (memories) and per memory (comments).
ALTER TABLE memories ADD COLUMN client_id TEXT;
CREATE UNIQUE INDEX memories_client_once ON memories(event_id, client_id) WHERE client_id IS NOT NULL;
ALTER TABLE comments ADD COLUMN client_id TEXT;
CREATE UNIQUE INDEX comments_client_once ON comments(memory_id, client_id) WHERE client_id IS NOT NULL;
