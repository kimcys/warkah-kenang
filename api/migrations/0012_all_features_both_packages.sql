-- Warkah Satu Majlis (RM79, "foto") now has every feature, like Warkah Dua Majlis; the two differ only in the number of events.
-- Packages copy their flags into the wedding's entitlement when granted, so couples who already hold RM79 need the flags set on their row too.
UPDATE entitlements SET flags_json = json_set(COALESCE(NULLIF(flags_json, ''), '{}'), '$.video', json('true'), '$.strip3', json('true'), '$.boomerang', json('true'), '$.zip', json('true'), '$.reel', json('true')) WHERE package = 'foto';
