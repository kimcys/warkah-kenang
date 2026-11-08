-- Free events now include every feature, with a code-enforced allowance of three total memories per event.
-- Keep package ids, event slots, access periods, approval settings, orders and existing memories unchanged.
UPDATE entitlements
SET photo_cap = NULL, video_max_s = 15, voice_max_s = 60, frames_cap = NULL,
    flags_json = json_set(COALESCE(NULLIF(flags_json, ''), '{}'),
      '$.video', json('true'), '$.strip3', json('true'), '$.boomerang', json('true'), '$.zip', json('true'), '$.reel', json('true'))
WHERE package = 'preview';
