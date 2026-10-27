-- 'guest' for guest uploads, 'couple' for the couple's own throwback photos (always approved).
ALTER TABLE memories ADD COLUMN source TEXT NOT NULL DEFAULT 'guest';
