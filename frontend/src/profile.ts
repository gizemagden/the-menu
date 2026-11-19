import { DEFAULT_THEME, type ThemeConfig, type ThemeKey } from "./themes";

/**
 * Business profile kept in this browser only (no backend support yet): the
 * business name, the app accent colour, the public menu theme and whether the
 * onboarding flow was finished or skipped.
 */
export type BusinessProfile = {
  businessName: string;
  /** Accent used by this app (buttons, highlights). */
  accent: string | null;
  /** How the public menu looks. */
  theme: ThemeConfig;
  /** Themes applied before, newest first. */
  recentThemes: ThemeKey[];
  onboarded: boolean;
};

const KEY = "the-menu:profile";

const DEFAULTS: BusinessProfile = {
  businessName: "",
  accent: null,
  theme: DEFAULT_THEME,
  recentThemes: [],
  onboarded: false,
};

export const ACCENTS = [
  { name: "Evergreen", hex: "#1f6f5c" },
  { name: "Ocean", hex: "#1d5fa8" },
  { name: "Plum", hex: "#7a3b8f" },
  { name: "Terracotta", hex: "#b4532a" },
  { name: "Graphite", hex: "#3d4350" },
] as const;

export function readProfile(): BusinessProfile {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const stored = JSON.parse(raw) as Partial<BusinessProfile>;
    return {
      ...DEFAULTS,
      ...stored,
      theme: { ...DEFAULT_THEME, ...(stored.theme ?? {}) },
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveProfile(patch: Partial<BusinessProfile>): BusinessProfile {
  const next = { ...readProfile(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage unavailable: the change still applies for this session
  }
  return next;
}

/** Save a theme and remember it in the recently-used list. */
export function applyTheme(theme: ThemeConfig): BusinessProfile {
  const recent = [
    theme.key,
    ...readProfile().recentThemes.filter((k) => k !== theme.key),
  ].slice(0, 3);
  return saveProfile({ theme, recentThemes: recent });
}
