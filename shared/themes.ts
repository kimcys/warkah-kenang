export const THEME_NAMES = ["royal-gold", "lover", "glasshouse", "enchanted-garden", "midnight", "terracotta", "custom"] as const;
export type ThemeName = (typeof THEME_NAMES)[number];

/** Page decorations on the guest landing page. "minimal" is none. */
export const DECORATIONS = ["minimal", "botanical", "paper", "songket", "floral", "geometric", "sparkle", "lace", "waves"] as const;
export type Decoration = (typeof DECORATIONS)[number];

export interface Theme {
  name: ThemeName;
  ink: string;
  accent: string;
  soft: string;
  paper: string;
  layout: "framed" | "full";
  decoration: Decoration;
}

/** Colours from events/demo.json. */
export const DEFAULT_THEME: Theme = { name: "royal-gold", ink: "#6B2119", accent: "#B98A3E", soft: "#E0C9A0", paper: "#F5EDE0", layout: "framed", decoration: "minimal" };

/** The colour sets a couple can pick from. The app mirrors them in src/lib/themes.js (a test keeps the two equal). */
export const THEME_PRESETS: Record<Exclude<ThemeName, "custom">, Theme> = {
  "royal-gold": DEFAULT_THEME,
  lover: { name: "lover", ink: "#7A1F3D", accent: "#C2576F", soft: "#F0C9D1", paper: "#FBF1F2", layout: "framed", decoration: "minimal" },
  glasshouse: { name: "glasshouse", ink: "#1F4B4A", accent: "#5E9C8F", soft: "#BFDCD3", paper: "#F1F7F5", layout: "framed", decoration: "minimal" },
  "enchanted-garden": { name: "enchanted-garden", ink: "#2F4A2B", accent: "#8A9A4B", soft: "#D4DDB5", paper: "#F4F6EA", layout: "framed", decoration: "minimal" },
  midnight: { name: "midnight", ink: "#1B2A4A", accent: "#C8A24A", soft: "#CBD3E6", paper: "#F3F4F8", layout: "framed", decoration: "minimal" },
  terracotta: { name: "terracotta", ink: "#8A3B22", accent: "#D08A4E", soft: "#EBCDB4", paper: "#FAF1EA", layout: "framed", decoration: "minimal" }
};
