import { describe, expect, it } from "vitest";
import { onColor } from "./theme";

describe("onColor", () => {
  it("uses white on dark accents", () => {
    expect(onColor("#1f6f5c")).toBe("#ffffff");
  });

  it("uses ink on light accents", () => {
    expect(onColor("#f5d042")).toBe("#141412");
  });
});
