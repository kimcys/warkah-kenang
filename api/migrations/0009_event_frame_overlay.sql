-- A couple's own camera frame: the R2 key of a transparent PNG laid over each guest photo. NULL = none.
ALTER TABLE events ADD COLUMN frame_key TEXT;
