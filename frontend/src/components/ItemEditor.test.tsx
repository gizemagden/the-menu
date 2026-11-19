import { describe, expect, it } from "vitest";
import { validate } from "./ItemEditor";

const valid = {
  name: "Soup",
  description: "Tomato and basil",
  type: "Starters",
  price: "6.50",
};

describe("validate", () => {
  it("accepts a complete item", () => {
    expect(validate(valid)).toEqual({});
  });

  it("flags short name and description", () => {
    const errors = validate({ ...valid, name: "ab", description: "short" });
    expect(errors.name).toBeDefined();
    expect(errors.description).toBeDefined();
  });

  it("flags a missing category", () => {
    expect(validate({ ...valid, type: "  " }).type).toBeDefined();
  });

  it("flags empty, non-numeric and negative prices", () => {
    expect(validate({ ...valid, price: "" }).price).toBeDefined();
    expect(validate({ ...valid, price: "abc" }).price).toBeDefined();
    expect(validate({ ...valid, price: "-1" }).price).toBeDefined();
  });
});
