-- A "wedding" row can now be any celebration: a birthday, an open house, a company dinner. The table keeps its name and every id;
-- existing rows are weddings. Kinds other than 'wedding' have one name, stored in partner1 with partner2 left empty ('').
ALTER TABLE weddings ADD COLUMN kind TEXT NOT NULL DEFAULT 'wedding'
  CHECK (kind IN ('wedding', 'birthday', 'open_house', 'corporate', 'thanksgiving', 'other'));
