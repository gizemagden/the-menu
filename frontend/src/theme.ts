export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "the-menu:theme";

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(full.slice(i, i + 2), 16) || 0));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** White or ink, whichever has more contrast on the given background. */
export function onColor(hex: string): string {
  const L = luminance(hex);
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.0571 ? "#ffffff" : "#141412";
}

export function getStoredMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "dark" || stored === "light") return stored;
  } catch {
    // storage unavailable: fall through to the system preference
  }
  return typeof matchMedia === "function" &&
    matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function applyMode(mode: ThemeMode): void {
  document.documentElement.dataset.theme = mode;
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // ignore: the mode still applies for this session
  }
}

/**
 * Swap the business accent. Hover, soft and text shades follow automatically;
 * on-accent flips between white and ink to stay readable. Pass null to go back
 * to the default accent.
 */
export function applyAccent(hex: string | null): void {
  const root = document.documentElement.style;
  if (!hex) {
    root.removeProperty("--accent-base");
    root.removeProperty("--on-accent");
    return;
  }
  root.setProperty("--accent-base", hex);
  root.setProperty("--on-accent", onColor(hex));
}
