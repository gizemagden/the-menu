import { describe, expect, it } from "vitest";
import { formatPrice, priceValue } from "./price";

describe("price helpers", () => {
  it("formats numeric strings as pounds", () => {
    expect(formatPrice("12.5")).toBe("£12.50");
  });

  it("leaves non-numeric prices as typed", () => {
    expect(formatPrice("market price")).toBe("market price");
  });

  it("treats non-numeric prices as 0 for sorting", () => {
    expect(priceValue("abc")).toBe(0);
    expect(priceValue("7.25")).toBe(7.25);
  });
});
