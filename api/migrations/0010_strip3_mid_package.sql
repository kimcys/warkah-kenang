-- The 3-photo strip now comes with the mid package (foto), not only the top one. Packages copy their flags into the wedding's
-- entitlement when granted, so couples who already hold the mid package need the flag set on their row too.
UPDATE entitlements SET flags_json = json_set(COALESCE(NULLIF(flags_json, ''), '{}'), '$.strip3', json('true')) WHERE package = 'foto';
