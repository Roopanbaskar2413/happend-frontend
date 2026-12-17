import { describe, expect, it } from "vitest";
import { humanizeSlug } from "./text.js";

describe("humanizeSlug", () => {
  it.each([
    ["local_life", "Local Life"],
    ["bus", "Bus"],
    ["  mid  ", "Mid"],
    ["sea_food__spots", "Sea Food Spots"],
  ])("%s -> %s", (input, expected) => {
    expect(humanizeSlug(input)).toBe(expected);
  });

  it("passes empty values through", () => {
    expect(humanizeSlug("")).toBe("");
    expect(humanizeSlug(null)).toBeNull();
  });
});
