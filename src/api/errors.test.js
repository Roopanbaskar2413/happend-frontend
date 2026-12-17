import { describe, expect, it } from "vitest";
import { detailToMessage } from "./errors.js";

describe("detailToMessage", () => {
  it("uses a string detail as is", () => {
    expect(detailToMessage("Email already registered", "fallback")).toBe("Email already registered");
  });

  it("turns a FastAPI 422 list into readable text, not [object Object]", () => {
    const detail = [
      { loc: ["body", "arrival_date"], msg: "Value error, departure_date must be on or after arrival_date", type: "value_error" },
      { loc: ["body", "start_time"], msg: "String should match pattern '^\\d{2}:\\d{2}$'", type: "string_pattern_mismatch" },
    ];
    const msg = detailToMessage(detail, "fallback");
    expect(msg).toContain("departure_date must be on or after arrival_date");
    expect(msg).toContain("String should match pattern");
    expect(msg).not.toContain("[object Object]");
    expect(msg).not.toContain("Value error,");
  });

  it("removes repeated messages", () => {
    const detail = [{ msg: "Field required" }, { msg: "Field required" }];
    expect(detailToMessage(detail, "x")).toBe("Field required");
  });

  it.each([undefined, null, "", "   ", [], [{}], { msg: "x" }, 404])("falls back for %s", (detail) => {
    expect(detailToMessage(detail, "fallback")).toBe("fallback");
  });
});
