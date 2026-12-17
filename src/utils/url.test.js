import { describe, expect, it } from "vitest";
import { safeHref } from "./url.js";

describe("safeHref", () => {
  it.each([
    ["https://www.booking.com/hotel/in/x.html", "https://www.booking.com/hotel/in/x.html"],
    ["http://example.com", "http://example.com/"],
    ["  https://maps.google.com/?q=11.93,79.83  ", "https://maps.google.com/?q=11.93,79.83"],
  ])("keeps http(s) link %s", (input, expected) => {
    expect(safeHref(input)).toBe(expected);
  });

  it.each([
    "javascript:alert(document.cookie)",
    "JavaScript:alert(1)",
    " javascript:alert(1)",
    "java\tscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
    "mailto:someone@example.com",
    "/relative/path",
    "//evil.example.com",
    "not a url",
    "",
    "   ",
    null,
    undefined,
    42,
    { href: "https://example.com" },
  ])("drops %s", (input) => {
    expect(safeHref(input)).toBeNull();
  });
});
