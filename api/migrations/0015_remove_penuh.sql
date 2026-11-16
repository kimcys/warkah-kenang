-- Warkah Dua Majlis no longer exists. A wedding that still holds it moves to Warkah Premium ("foto"), keeping as many event slots as it already
-- uses (at least one); access days and features are the same for both paid packages. Its paid order is relabelled to match.
UPDATE entitlements
SET package = 'foto',
    event_slots = MAX(1, (SELECT count(*) FROM events WHERE events.wedding_id = entitlements.wedding_id)),
    updated_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000
WHERE package = 'penuh';

UPDATE orders SET sku = 'package:foto' WHERE sku = 'package:penuh';
