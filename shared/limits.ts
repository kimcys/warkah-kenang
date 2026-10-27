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
  videoBytes: 10 * 1024 * 1024,
  /** Hard stop per event, whatever the package, so a flood cannot run up storage. */
  maxMemoriesPerEvent: 5000,
  pageDefault: 60,
  pageMax: 100,
  bulkStatusMax: 200
} as const;
