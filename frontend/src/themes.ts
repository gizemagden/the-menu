/**
 * Menu themes (design: "Themes · anatomy, tokens, rules"). A theme is one
 * package: colour set per mode, font pairing, shape, layout and details.
 * Owners only choose an accent, mood, font, shape and background; everything
 * else is generated and auto-corrected so text always stays readable.
 */
export type ThemeKey =
  | "classic"
  | "minimal"
  | "bold"
  | "editorial"
  | "botanical"
  | "noir"
  | "playful"
  | "modern";
export type Mode = "light" | "dark";
export type Shape = "sharp" | "soft" | "round";
export type Background = "plain" | "texture" | "gradient";
export type FontKey =
  | "elegant"
  | "clean"
  | "loud"
  | "editorial"
  | "soft"
  | "deco"
  | "friendly"
  | "modern"
  | "handwritten";
export type Mood = "elegant" | "clean" | "bold" | "natural" | "dark" | "fun";

type Palette = {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  divider: string;
};

export type ThemeDef = {
  key: ThemeKey;
  name: string;
  mood: string;
  tags: Mood[];
  for: string;
  modes: Mode[];
  accent: string;
  font: FontKey;
  shape: Shape;
  layout: "list" | "cards" | "grid";
  bg: Background;
  texture: "paper" | "lines" | "dots" | "grid" | "leaf" | "none";
  cat: string;
  leaders: boolean;
  price: "text" | "muted" | "fill" | "accent" | "soft";
  header: "center" | "left" | "block";
  border: "none" | "thin" | "thick";
  light?: Palette;
  dark?: Palette;
};

export const FONTS: Record<
  FontKey,
  { label: string; head: string; body: string; weight: number; family: string }
> = {
  elegant: { label: "Elegant", head: "'Playfair Display', Georgia, serif", body: "Lora, Georgia, serif", weight: 700, family: "Playfair+Display:wght@600;700&family=Lora:wght@400;600" },
  clean: { label: "Clean", head: "Inter, system-ui, sans-serif", body: "Inter, system-ui, sans-serif", weight: 300, family: "Inter:wght@300;400;600" },
  loud: { label: "Loud", head: "'Archivo Black', Impact, sans-serif", body: "Archivo, system-ui, sans-serif", weight: 400, family: "Archivo+Black&family=Archivo:wght@400;600" },
  editorial: { label: "Editorial", head: "'DM Serif Display', Georgia, serif", body: "'DM Sans', system-ui, sans-serif", weight: 400, family: "DM+Serif+Display&family=DM+Sans:wght@400;600" },
  soft: { label: "Soft", head: "Fraunces, Georgia, serif", body: "'Nunito Sans', system-ui, sans-serif", weight: 600, family: "Fraunces:wght@500;600&family=Nunito+Sans:wght@400;700" },
  deco: { label: "Deco", head: "'Bodoni Moda', Didot, serif", body: "Jost, system-ui, sans-serif", weight: 700, family: "Bodoni+Moda:wght@500;700&family=Jost:wght@400;500" },
  friendly: { label: "Friendly", head: "'Baloo 2', system-ui, sans-serif", body: "Nunito, system-ui, sans-serif", weight: 700, family: "Baloo+2:wght@600;700&family=Nunito:wght@400;700" },
  modern: { label: "Modern", head: "'Space Grotesk', system-ui, sans-serif", body: "Inter, system-ui, sans-serif", weight: 700, family: "Space+Grotesk:wght@500;700&family=Inter:wght@400;600" },
  handwritten: { label: "Handwritten", head: "Caveat, 'Comic Sans MS', cursive", body: "Nunito, system-ui, sans-serif", weight: 700, family: "Caveat:wght@700&family=Nunito:wght@400;700" },
};

export const THEMES: Record<ThemeKey, ThemeDef> = {
  classic: { key: "classic", name: "Classic", mood: "Warm, traditional", tags: ["elegant"], for: "restaurants, bakeries", modes: ["light", "dark"], accent: "#8C2F1B", font: "elegant", shape: "sharp", layout: "list", bg: "texture", texture: "paper", cat: "centered", leaders: true, price: "text", header: "center", border: "none",
    light: { bg: "#F6F0E4", surface: "#FBF7EE", text: "#2A2118", muted: "#66584A", divider: "#D3C5AD" }, dark: { bg: "#1D1813", surface: "#26201A", text: "#F1E8D8", muted: "#BFB09A", divider: "#4A3F33" } },
  minimal: { key: "minimal", name: "Minimal", mood: "Calm, lots of space", tags: ["clean"], for: "salons, studios, consultants", modes: ["light", "dark"], accent: "#1F6F5C", font: "clean", shape: "soft", layout: "list", bg: "plain", texture: "none", cat: "caps", leaders: false, price: "muted", header: "left", border: "none",
    light: { bg: "#FFFFFF", surface: "#FFFFFF", text: "#161616", muted: "#636363", divider: "#E8E8E8" }, dark: { bg: "#111111", surface: "#181818", text: "#F2F2F2", muted: "#A3A3A3", divider: "#2A2A2A" } },
  bold: { key: "bold", name: "Bold", mood: "Loud, high contrast", tags: ["bold", "fun"], for: "cafés, bars, street food", modes: ["light", "dark"], accent: "#E63B19", font: "loud", shape: "sharp", layout: "cards", bg: "plain", texture: "none", cat: "block", leaders: false, price: "fill", header: "block", border: "thick",
    light: { bg: "#FFF1C9", surface: "#FFFFFF", text: "#111111", muted: "#3B3B3B", divider: "#111111" }, dark: { bg: "#0E0E0E", surface: "#1B1B1B", text: "#FFFFFF", muted: "#CFCFCF", divider: "#FFFFFF" } },
  editorial: { key: "editorial", name: "Editorial", mood: "Magazine, image-led", tags: ["elegant", "bold"], for: "photo studios, boutiques", modes: ["light", "dark"], accent: "#B42318", font: "editorial", shape: "sharp", layout: "cards", bg: "plain", texture: "none", cat: "big", leaders: false, price: "text", header: "left", border: "none",
    light: { bg: "#F3F1EC", surface: "#F3F1EC", text: "#141414", muted: "#575757", divider: "#141414" }, dark: { bg: "#121212", surface: "#121212", text: "#F5F5F0", muted: "#ABABA4", divider: "#F5F5F0" } },
  botanical: { key: "botanical", name: "Botanical", mood: "Soft, airy, natural", tags: ["natural"], for: "spas, florists, wellness", modes: ["light", "dark"], accent: "#3E7C4F", font: "soft", shape: "round", layout: "grid", bg: "gradient", texture: "leaf", cat: "leaf", leaders: false, price: "accent", header: "center", border: "none",
    light: { bg: "#EEF3EA", surface: "#FFFFFF", text: "#1F2E22", muted: "#52675A", divider: "#D3DFCF" }, dark: { bg: "#121A14", surface: "#1A251D", text: "#E8F0E6", muted: "#A8BBA9", divider: "#2F4033" } },
  noir: { key: "noir", name: "Noir", mood: "Dark, moody, luxe", tags: ["dark", "elegant"], for: "barbers, cocktail bars, tattoo studios", modes: ["dark"], accent: "#C9A227", font: "deco", shape: "sharp", layout: "list", bg: "texture", texture: "lines", cat: "capsrule", leaders: false, price: "accent", header: "center", border: "thin",
    dark: { bg: "#0B0B0C", surface: "#141416", text: "#F2EEE6", muted: "#A9A398", divider: "#2E2B27" } },
  playful: { key: "playful", name: "Playful", mood: "Bright, bouncy, fun", tags: ["fun"], for: "kids, ice cream, classes", modes: ["light", "dark"], accent: "#FF4F7B", font: "friendly", shape: "round", layout: "cards", bg: "texture", texture: "dots", cat: "sticker", leaders: false, price: "soft", header: "center", border: "none",
    light: { bg: "#FFF6EE", surface: "#FFFFFF", text: "#2B1B3D", muted: "#66587A", divider: "#F2DCE6" }, dark: { bg: "#1E1430", surface: "#2A1D42", text: "#FFF4FA", muted: "#CDBEDC", divider: "#3F2E5C" } },
  modern: { key: "modern", name: "Modern Tech", mood: "Clean, cool, precise", tags: ["clean"], for: "coaches, freelancers, agencies", modes: ["light", "dark"], accent: "#4F46E5", font: "modern", shape: "soft", layout: "grid", bg: "texture", texture: "grid", cat: "label", leaders: false, price: "text", header: "left", border: "thin",
    light: { bg: "#F4F6F8", surface: "#FFFFFF", text: "#0F172A", muted: "#556070", divider: "#E1E5EA" }, dark: { bg: "#0B0F14", surface: "#131A22", text: "#E6EDF3", muted: "#97A3B1", divider: "#243040" } },
};

export const THEME_KEYS = Object.keys(THEMES) as ThemeKey[];

export const MOODS: { value: Mood | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "elegant", label: "Elegant" },
  { value: "clean", label: "Clean" },
  { value: "bold", label: "Bold" },
  { value: "natural", label: "Natural" },
  { value: "dark", label: "Dark" },
  { value: "fun", label: "Fun" },
];

/** What an owner chooses. null means "use the theme's own value". */
export type ThemeConfig = {
  key: ThemeKey;
  mode: Mode;
  accent: string | null;
  font: FontKey | null;
  shape: Shape | null;
  bg: Background | null;
};

export const DEFAULT_THEME: ThemeConfig = {
  key: "classic",
  mode: "light",
  accent: null,
  font: null,
  shape: null,
  bg: null,
};

/* ---------- colour maths (design: "How auto-correction works") ---------- */

function rgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0) as [
    number,
    number,
    number,
  ];
}

function toHex(c: number[]): string {
  return (
    "#" +
    c
      .map((v) =>
        Math.round(Math.max(0, Math.min(255, v)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase()
  );
}

export function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
}

function lum(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Nudge `colour` toward black/white until it reaches `min` against `bg`. */
export function ensure(colour: string, bg: string, min: number): string {
  const target = lum(bg) > 0.35 ? "#000000" : "#FFFFFF";
  let out = colour;
  for (let i = 1; i <= 20 && contrast(out, bg) < min; i++) {
    out = mix(colour, target, i * 0.05);
  }
  return out;
}

/** A fill plus a label colour that is readable on it (4.5:1). */
export function onFill(fill: string): { fill: string; on: string } {
  const w = contrast("#FFFFFF", fill);
  const k = contrast("#141414", fill);
  if (Math.max(w, k) >= 4.5) return { fill, on: w >= k ? "#FFFFFF" : "#141414" };
  const target = w >= k ? "#000000" : "#FFFFFF";
  const on = w >= k ? "#FFFFFF" : "#141414";
  let f = fill;
  for (let i = 1; i <= 20 && contrast(on, f) < 4.5; i++) {
    f = mix(fill, target, i * 0.05);
  }
  return { fill: f, on };
}

/* ---------- resolving a config into concrete tokens ---------- */

export type Resolved = {
  def: ThemeDef;
  mode: Mode;
  pal: Palette;
  accent: string;
  fill: string;
  onFill: string;
  text: string;
  price: string;
  soft: string;
  softText: string;
  font: (typeof FONTS)[FontKey];
  fontKey: FontKey;
  shape: Shape;
  bg: Background;
  radius: { card: number; chip: number };
  /** True when an accent had to be adjusted to stay readable. */
  adjusted: boolean;
};

export function resolveTheme(config: ThemeConfig): Resolved {
  const def = THEMES[config.key];
  const mode = def.modes.includes(config.mode) ? config.mode : def.modes[0];
  const pal = (def[mode] ?? def.light ?? def.dark) as Palette;
  const accent = config.accent ?? def.accent;
  const fp = onFill(ensure(accent, pal.bg, 3));
  const text = ensure(accent, pal.bg, 4.5);
  const price = ensure(accent, pal.surface, 4.5);
  const soft = mix(accent, pal.surface, 0.86);
  const softText = ensure(accent, soft, 4.5);
  const shape = config.shape ?? def.shape;
  const fontKey = config.font ?? def.font;
  return {
    def,
    mode,
    pal,
    accent,
    fill: fp.fill,
    onFill: fp.on,
    text,
    price,
    soft,
    softText,
    font: FONTS[fontKey],
    fontKey,
    shape,
    bg: config.bg ?? def.bg,
    radius:
      shape === "sharp"
        ? { card: 2, chip: 0 }
        : shape === "soft"
          ? { card: 10, chip: 8 }
          : { card: 22, chip: 999 },
    adjusted: fp.fill !== accent || text !== accent || price !== accent,
  };
}

/** Add the Google Fonts stylesheet for a pairing once. */
export function loadFont(key: FontKey): void {
  if (typeof document === "undefined") return;
  const id = `menu-font-${key}`;
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${FONTS[key].family}&display=swap`;
  document.head.appendChild(link);
}
