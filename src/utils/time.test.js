import { describe, expect, it } from "vitest";
import { formatTime12h, formatWindows } from "./time.js";

describe("formatTime12h", () => {
  it.each([
    ["00:00", "12:00 AM"],
    ["00:05", "12:05 AM"],
    ["09:30", "9:30 AM"],
    ["12:00", "12:00 PM"],
    ["13:07", "1:07 PM"],
    ["23:59", "11:59 PM"],
  ])("%s -> %s", (input, expected) => {
    expect(formatTime12h(input)).toBe(expected);
  });
});

describe("formatWindows", () => {
  it("joins several opening windows", () => {
    expect(formatWindows(["10:00-14:00", "18:30-22:00"])).toBe("10:00 AM–2:00 PM, 6:30 PM–10:00 PM");
  });

  it("returns an empty string for no windows", () => {
    expect(formatWindows(undefined)).toBe("");
    expect(formatWindows([])).toBe("");
  });
});
