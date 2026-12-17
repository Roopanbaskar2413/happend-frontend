import { describe, expect, it } from "vitest";
import { computeSummary } from "./memorySummary.js";

describe("computeSummary", () => {
  it("counts done and skipped stops and spend, ignoring travel legs", () => {
    const itinerary = {
      days: [
        {
          items: [
            { kind: "place", title: "Promenade Beach", cost_pp: 0 },
            { kind: "travel", title: "Drive", cost_pp: 120 },
            { kind: "meal", title: "Lunch", cost_pp: 350, status: "done" },
          ],
        },
        {
          items: [
            { kind: "place", title: "Auroville", cost_pp: 200, status: "skipped" },
            { kind: "place", title: "Paradise Beach", cost_pp: 150 },
          ],
        },
      ],
    };
    expect(computeSummary(itinerary)).toEqual({
      days: 2,
      done_count: 3,
      skipped_count: 1,
      total_spend: 500,
      places_visited: ["Promenade Beach", "Paradise Beach"],
    });
  });

  it("handles a missing itinerary", () => {
    expect(computeSummary(null)).toEqual({
      days: 0,
      done_count: 0,
      skipped_count: 0,
      total_spend: 0,
      places_visited: [],
    });
  });
});
