export const THEME_NAMES = ["royal-gold", "lover", "glasshouse", "enchanted-garden"] as const;
export type ThemeName = (typeof THEME_NAMES)[number];

export interface Theme {
  name: ThemeName;
  ink: string;
  accent: string;
  soft: string;
  paper: string;
  layout: "framed" | "full";
}

/** Colours from events/demo.json. */
export const DEFAULT_THEME: Theme = { name: "royal-gold", ink: "#6B2119", accent: "#B98A3E", soft: "#E0C9A0", paper: "#F5EDE0", layout: "framed" };
