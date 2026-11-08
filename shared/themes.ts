/** Selectable palettes and legacy names accepted for existing saved weddings. */
export const REFERENCE_PALETTE_IDS = ["palette-evermore", "palette-lover", "palette-midnights", "palette-speak-now", "palette-taylor-swift", "palette-reputation", "palette-fearless", "palette-1989", "palette-red", "palette-folklore", "palette-showgirl", "palette-poets-department"] as const;
export const LEGACY_THEME_NAMES = ["lover", "glasshouse", "enchanted-garden", "midnight", "terracotta"] as const;
export const THEME_NAMES = ["royal-gold", ...REFERENCE_PALETTE_IDS, ...LEGACY_THEME_NAMES, "custom"] as const;
export type ThemeName = (typeof THEME_NAMES)[number];
export type SelectableThemeName = "royal-gold" | (typeof REFERENCE_PALETTE_IDS)[number];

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

/** Shared cream paper across all palette choices. */
export const THEME_PAPER = "#F5EDE0";

/** Colours from events/demo.json. */
export const DEFAULT_THEME: Theme = { name: "royal-gold", ink: "#6B2119", accent: "#B98A3E", soft: "#E0C9A0", paper: THEME_PAPER, layout: "framed", decoration: "minimal" };

/** Approximate swatches sampled from the supplied JPEG references; see docs/palette-reference.md. */
export const PALETTE_REFERENCES = {
  "palette-evermore": { label: "Evermore", file: "IMG_5831.JPG", swatches: ["#C9C5C2", "#A99D87", "#DD793E", "#997867", "#A46E4A", "#7B797C", "#616155", "#56352E", "#3D2F2F"] },
  "palette-lover": { label: "Lover", file: "IMG_5832.JPG", swatches: ["#F7EDD2", "#F8D1D4", "#F2C2D2", "#F8B9C2", "#D3C4D7", "#E9B5CC", "#F0A9CB", "#7AB6D8", "#DB6BA3"] },
  "palette-midnights": { label: "Midnights", file: "IMG_5833.JPG", swatches: ["#E3E5E0", "#BBB1A8", "#AC9794", "#6F9FAB", "#7992A6", "#60688D", "#635161", "#543B50", "#282735"] },
  "palette-speak-now": { label: "Speak Now", file: "IMG_5834.JPG", swatches: ["#A866A4", "#8A5897", "#954E88", "#643271", "#692A61", "#5A3761", "#542A5C", "#492934", "#47263B"] },
  "palette-taylor-swift": { label: "Taylor Swift", file: "IMG_5835.JPG", swatches: ["#77C1B2", "#61B993", "#3CACD4", "#2FA39A", "#008B42", "#478789", "#006380", "#3E5D31", "#264E34"] },
  "palette-reputation": { label: "Reputation", file: "IMG_5836.JPG", swatches: ["#F4F9FF", "#E4E3DE", "#D5D5D7", "#B5BAB6", "#A2A2A2", "#7F7D80", "#4F5054", "#3B3D3C", "#28282A"] },
  "palette-fearless": { label: "Fearless", file: "IMG_5837.JPG", swatches: ["#F5EBC8", "#EDE1A5", "#DFC990", "#ECD69D", "#C8A86B", "#C0A65C", "#C19652", "#91662F", "#6F4821"] },
  "palette-1989": { label: "1989", file: "IMG_5838.JPG", swatches: ["#BAC0CC", "#B6C8D4", "#D4D1C0", "#96B3D1", "#91AEBE", "#8B9CAC", "#7098BB", "#718495", "#527DAA"] },
  "palette-red": { label: "Red", file: "IMG_5839.JPG", swatches: ["#C6B1A0", "#B79476", "#CA4234", "#8A6749", "#94491F", "#A52A2F", "#7C2025", "#66362A", "#65232D"] },
  "palette-folklore": { label: "Folklore", file: "IMG_5840.JPG", swatches: ["#D1D6D0", "#C5C5C5", "#B1B2B6", "#AAAEAD", "#9B9A98", "#848587", "#837F7E", "#686868", "#3F3E3C"] },
  "palette-showgirl": { label: "The Life of a Showgirl", file: "IMG_5841.JPG", swatches: ["#DCEBE4", "#AED2CE", "#BBDACA", "#FF894C", "#DB4834", "#66C0A4", "#698C6B", "#59734C", "#B92928"] },
  "palette-poets-department": { label: "The Tortured Poets Department", file: "IMG_5842.JPG", swatches: ["#EFF0EA", "#D8CFC8", "#BDB7AB", "#96887B", "#A89A8F", "#837F7C", "#5B5A58", "#4E403D", "#33292A"] },
} as const;

/** Available in the picker. Saved weddings are never migrated automatically. */
export const THEME_PRESETS: Record<SelectableThemeName, Theme> = {
  "royal-gold": DEFAULT_THEME,
  "palette-evermore": { name: "palette-evermore", ink: "#3D2F2F", accent: "#DD793E", soft: "#AA9E88", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-lover": { name: "palette-lover", ink: "#9B4C74", accent: "#DB6BA3", soft: "#FBE7E8", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-midnights": { name: "palette-midnights", ink: "#282735", accent: "#6F9FAB", soft: "#BBB1A8", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-speak-now": { name: "palette-speak-now", ink: "#47263B", accent: "#A866A4", soft: "#B392BB", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-taylor-swift": { name: "palette-taylor-swift", ink: "#264E34", accent: "#008B42", soft: "#81C7A9", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-reputation": { name: "palette-reputation", ink: "#28282A", accent: "#7F7D80", soft: "#E4E3DE", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-fearless": { name: "palette-fearless", ink: "#6F4821", accent: "#C19652", soft: "#EDE1A5", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-1989": { name: "palette-1989", ink: "#466A91", accent: "#7098BB", soft: "#E8EEF2", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-red": { name: "palette-red", ink: "#65232D", accent: "#CA4234", soft: "#C1A389", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-folklore": { name: "palette-folklore", ink: "#3F3E3C", accent: "#686868", soft: "#C5C5C5", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-showgirl": { name: "palette-showgirl", ink: "#B92928", accent: "#FF894C", soft: "#D5E8E6", paper: THEME_PAPER, layout: "framed", decoration: "minimal" },
  "palette-poets-department": { name: "palette-poets-department", ink: "#33292A", accent: "#96887B", soft: "#D8CFC8", paper: THEME_PAPER, layout: "framed", decoration: "minimal" }
};

/** Compatibility only: keep old colours and names valid for editing and undo. */
export const LEGACY_THEME_PRESETS: Record<(typeof LEGACY_THEME_NAMES)[number], Theme> = {
  lover: { name: "lover", ink: "#7A1F3D", accent: "#C2576F", soft: "#F0C9D1", paper: "#FBF1F2", layout: "framed", decoration: "minimal" },
  glasshouse: { name: "glasshouse", ink: "#1F4B4A", accent: "#5E9C8F", soft: "#BFDCD3", paper: "#F1F7F5", layout: "framed", decoration: "minimal" },
  "enchanted-garden": { name: "enchanted-garden", ink: "#2F4A2B", accent: "#8A9A4B", soft: "#D4DDB5", paper: "#F4F6EA", layout: "framed", decoration: "minimal" },
  midnight: { name: "midnight", ink: "#1B2A4A", accent: "#C8A24A", soft: "#CBD3E6", paper: "#F3F4F8", layout: "framed", decoration: "minimal" },
  terracotta: { name: "terracotta", ink: "#8A3B22", accent: "#D08A4E", soft: "#EBCDB4", paper: "#FAF1EA", layout: "framed", decoration: "minimal" }
};
