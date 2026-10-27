-- Full names are shown on cards and Story images; short names stay in partner1/partner2.
ALTER TABLE weddings ADD COLUMN partner1_full TEXT;
ALTER TABLE weddings ADD COLUMN partner2_full TEXT;
