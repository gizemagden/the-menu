import { describe, expect, it } from "vitest";
import {
  contrast,
  DEFAULT_THEME,
  ensure,
  resolveTheme,
  THEME_KEYS,
  THEMES,
} from "./themes";

describe("ensure", () => {
  it("keeps a colour that already passes", () => {
    expect(ensure("#000000", "#FFFFFF", 4.5)).toBe("#000000");
  });

  it("corrects a low-contrast accent to the minimum ratio", () => {
    const fixed = ensure("#F5D90A", "#FFFFFF", 4.5);
    expect(contrast(fixed, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("resolveTheme", () => {
  it("falls back to the theme's only mode (Noir is dark only)", () => {
    const r = resolveTheme({ ...DEFAULT_THEME, key: "noir", mode: "light" });
    expect(r.mode).toBe("dark");
  });

  it("makes prices readable for every theme, mode and a hard accent", () => {
    for (const key of THEME_KEYS) {
      for (const mode of THEMES[key].modes) {
        const r = resolveTheme({ ...DEFAULT_THEME, key, mode, accent: "#F5D90A" });
        expect(contrast(r.price, r.pal.surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(r.text, r.pal.bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(r.onFill, r.fill)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("reports when it had to adjust the accent", () => {
    expect(
      resolveTheme({ ...DEFAULT_THEME, accent: "#F5D90A" }).adjusted,
    ).toBe(true);
  });
});
