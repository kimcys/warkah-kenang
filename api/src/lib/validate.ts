import { EVENT_KINDS } from "../../../shared/event-kinds";
import type { Context } from "hono";
import * as v from "valibot";
import { DECORATIONS, THEME_NAMES } from "../../../shared/themes";
import { FRAME_IDS, isStripFrame } from "../../../shared/frames";

/** Parses the JSON body against a schema. Returns null on any problem; callers answer 400 invalid_input. */
export async function readJson<S extends v.GenericSchema>(c: Context, schema: S): Promise<v.InferOutput<S> | null> {
  const raw = await c.req.json().catch(() => undefined);
  const result = v.safeParse(schema, raw);
  return result.success ? result.output : null;
}

const text = (max: number, min = 1) => v.pipe(v.string(), v.trim(), v.minLength(min), v.maxLength(max));

export const NameField = text(60);
export const SlugField = v.pipe(v.string(), v.trim(), v.toLowerCase());
export const YmdField = v.pipe(
  v.string(),
  v.regex(/^\d{4}-\d{2}-\d{2}$/),
  v.check((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s), "invalid date")
);
const Hex = v.pipe(v.string(), v.regex(/^#[0-9a-fA-F]{6}$/));

export const ThemeSchema = v.strictObject({
  name: v.picklist(THEME_NAMES),
  ink: Hex,
  accent: Hex,
  soft: Hex,
  paper: Hex,
  layout: v.picklist(["framed", "full"]),
  decoration: v.optional(v.picklist(DECORATIONS))
});

const KindField = v.picklist(EVENT_KINDS);
// A wedding has two names; any other kind has one (a person, a family or a company), so partner2 may be left out.
const twoNamesFor = (kind: string | undefined, partner2: string | undefined | null) => (kind ?? "wedding") !== "wedding" || Boolean(partner2);

export const CreateWeddingSchema = v.pipe(v.strictObject({
  kind: v.optional(KindField),
  partner1: NameField,
  partner2: v.optional(text(60, 0)),
  partner1Full: v.optional(text(100)),
  partner2Full: v.optional(text(100)),
  weddingDate: v.optional(YmdField),
  venue: v.optional(text(120)),
  address: v.optional(text(200)),
  slug: v.optional(SlugField)
}), v.check((o) => twoNamesFor(o.kind, o.partner2), "a wedding needs two names"));

export const PatchWeddingSchema = v.pipe(
  v.strictObject({
    kind: v.optional(KindField),
    partner1: v.optional(NameField),
    partner2: v.optional(text(60, 0)),
    partner1Full: v.optional(v.nullable(text(100))),
    partner2Full: v.optional(v.nullable(text(100))),
    weddingDate: v.optional(v.nullable(YmdField)),
    venue: v.optional(v.nullable(text(120))),
    address: v.optional(v.nullable(text(200))),
    theme: v.optional(ThemeSchema)
  }),
  v.check((o) => Object.keys(o).length > 0, "empty patch")
);

const Hashtag = v.pipe(v.string(), v.trim(), v.regex(/^#?[A-Za-z0-9_]{2,30}$/));

export const CreateEventSchema = v.strictObject({
  name: text(80),
  date: v.optional(YmdField),
  slug: v.optional(SlugField),
  hashtag: v.optional(Hashtag)
});

const Line = text(140);
export const SettingsSchema = v.strictObject({
  autoApprove: v.optional(v.picklist(["off", "text", "all"])),
  thanks: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(400))),
  welcome: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(280))),
  // When the event starts (24-hour "19:00", or empty) and where, if it differs from the wedding's venue; whether guests first see a welcome screen.
  time: v.optional(v.union([v.literal(""), v.pipe(v.string(), v.regex(/^([01]\d|2[0-3]):[0-5]\d$/))])),
  location: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(120))),
  welcomeScreen: v.optional(v.boolean()),
  // The live wall: how it looks and plays on the screen at the event. Music is a YouTube address (the page builds the player from it).
  wall: v.optional(
    v.strictObject({
      layout: v.picklist(["meja", "satu", "galeri"]),
      seconds: v.picklist([5, 7, 10, 15]),
      showWishes: v.boolean(),
      showQr: v.boolean(),
      showTicker: v.boolean(),
      musicUrl: v.pipe(v.string(), v.trim(), v.maxLength(200), v.check((u) => u === "" || /^https:\/\/((www|m|music)\.)?(youtube\.com|youtu\.be)\//i.test(u), "not a YouTube address"))
    })
  ),
  // The frames guests may pick, in the couple's order (the first is the default). At least one must take a single photo.
  frames: v.optional(
    v.pipe(
      v.array(v.picklist(FRAME_IDS)),
      v.minLength(1),
      v.maxLength(FRAME_IDS.length),
      v.check((a) => new Set(a).size === a.length, "duplicate frame"),
      v.check((a) => a.some((f) => !isStripFrame(f)), "needs a single-photo frame")
    )
  ),
  prompts: v.optional(v.pipe(v.array(Line), v.maxLength(20))),
  quiz: v.optional(
    v.pipe(
      v.array(
        v.pipe(
          v.strictObject({ q: Line, options: v.pipe(v.array(Line), v.minLength(2), v.maxLength(4)), answer: v.pipe(v.number(), v.integer(), v.minValue(0)), note: v.optional(Line) }),
          v.check((q) => q.answer < q.options.length, "answer out of range")
        )
      ),
      v.maxLength(10)
    )
  )
});

export const PatchEventSchema = v.pipe(
  v.strictObject({
    name: v.optional(text(80)),
    date: v.optional(v.nullable(YmdField)),
    hashtag: v.optional(v.nullable(Hashtag)),
    acceptingUploads: v.optional(v.boolean()),
    settings: v.optional(SettingsSchema)
  }),
  v.check((o) => Object.keys(o).length > 0, "empty patch")
);
