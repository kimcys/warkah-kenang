// Limits shared by the API and (later) the app. They mirror firestore.rules and workers/media so the new backend accepts
// and refuses the same things as the old one.
export const MEMORY_TYPES = ["photo", "strip", "message", "voice", "video", "boomerang"] as const;
export type MemoryType = (typeof MEMORY_TYPES)[number];

export const MEMORY_STATUSES = ["pending", "approved", "rejected"] as const;
export type MemoryStatus = (typeof MEMORY_STATUSES)[number];

/** Same set and order as src/lib/reactions.js. */
export const REACTIONS = ["❤️", "😂", "🤲", "😍", "🔥", "🥹", "👏"] as const;

export const LIMITS = {
  name: 60,
  message: 400,
  captions: 600,
  prompt: 200,
  frame: 40,
  commentName: 40,
  commentText: 200,
  imageBytes: 3 * 1024 * 1024,
  audioBytes: 3 * 1024 * 1024,
  videoBytes: 15 * 1024 * 1024, // a 30 s clip recorded at about 1.8 Mbps is roughly 7 MB; this leaves room for an encoder that overshoots
  /** Hard stop per event, whatever the package, so a flood cannot run up storage. */
  maxMemoriesPerEvent: 5000,
  /**
   * Bytes of guests' files one event may take in one Malaysian day, by package, so anonymous uploads cannot run up storage. Percuma has
   * three memories in total, so 250 MB is far more than it can keep (a guest who deletes and sends again is still covered); Warkah
   * Premium's 10 GB is about 1,500 photos or 650 full-length videos in a day, well above a large wedding. The couple's own uploads are
   * not counted. Any other package id gets the Premium number.
   */
  dailyGuestBytes: { preview: 250 * 1024 * 1024, foto: 10 * 1024 * 1024 * 1024 } as Record<string, number>,
  pageDefault: 60,
  pageMax: 100,
  bulkStatusMax: 200
} as const;
