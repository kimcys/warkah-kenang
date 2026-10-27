-- A cover photo per event: the R2 key of the cropped image the couple uploaded. NULL = none.
ALTER TABLE events ADD COLUMN cover_key TEXT;
