export interface WeddingRow {
  id: string;
  owner_user_id: string;
  slug: string;
  partner1: string;
  partner2: string;
  /** wedding | birthday | open_house | corporate | thanksgiving | other (shared/event-kinds.ts). */
  kind: string;
  partner1_full: string | null;
  partner2_full: string | null;
  wedding_date: string | null;
  venue: string | null;
  address: string | null;
  theme_json: string;
  created_at: number;
}

export interface EventRow {
  id: string;
  wedding_id: string;
  slug: string;
  name: string;
  starts_at: number | null;
  hashtag: string | null;
  event_code: string | null;
  settings_json: string;
  accepting_uploads: number;
  cover_key: string | null;
  frame_key: string | null;
  deleted_at: number | null;
  /** Set by the daily cleanup once the event's data has been removed (day REMOVAL_DAYS, shared/access.ts). The row and its orders stay. */
  removed_at: number | null;
  created_at: number;
}

export interface EntitlementRow {
  wedding_id: string;
  package: string;
  event_slots: number;
  photo_cap: number | null;
  video_max_s: number;
  voice_max_s: number;
  frames_cap: number | null;
  access_days: number;
  flags_json: string;
  expires_at: number | null;
  updated_at: number;
}

export const DEFAULT_SETTINGS = { autoApprove: "off", thanks: "", welcome: "", time: "", location: "", welcomeScreen: false, prompts: [] as string[], quiz: [] as unknown[] };
