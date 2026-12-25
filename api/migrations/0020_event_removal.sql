-- Deletion is no longer tied to the package's access window. The wall still locks accessDays after the event (3 Percuma, 14 Premium), but
-- the data stays for the couple to download until 60 days after the event date (shared/access.ts REMOVAL_DAYS), for every package. The
-- daily cleanup then removes the memories, files, cover, frames and quiz, and stamps removed_at. The event row and its orders are kept.
ALTER TABLE events ADD COLUMN removed_at INTEGER;

-- memories.expire_at now means "removed at": the end of the 60th day after the event's own date (or the wedding date), Malaysia time, or
-- 60 days after the event was made when it has no date. The same rule as eventRemovesAt in api/src/lib/views.ts.
-- 5184000000 = 60 days in ms; 86399 s = 23:59:59; 28800 s = UTC+8.
UPDATE memories SET expire_at = COALESCE((
  SELECT CASE
    WHEN e.starts_at IS NOT NULL THEN (CAST(strftime('%s', date(e.starts_at / 1000 + 28800, 'unixepoch')) AS INTEGER) + 86399 - 28800) * 1000 + 5184000000
    WHEN w.wedding_date IS NOT NULL THEN (CAST(strftime('%s', w.wedding_date) AS INTEGER) + 86399 - 28800) * 1000 + 5184000000
    ELSE e.created_at + 5184000000
  END
  FROM events e JOIN weddings w ON w.id = e.wedding_id WHERE e.id = memories.event_id
), expire_at);
