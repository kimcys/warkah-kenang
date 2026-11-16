-- Video messages are now up to 30 seconds (was 15). Weddings store their limit when the package is granted, so the ones already on 15 are raised.
-- Anything else (a hand-set value, or video switched off with 0) is left alone.
UPDATE entitlements SET video_max_s = 30 WHERE video_max_s = 15;
