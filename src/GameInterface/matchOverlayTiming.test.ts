import { describe, expect, it } from "bun:test";
import { FULL_TIME_MS, FULL_TIME_PENALTIES_MS, fullTimeDelayMs } from "@/GameInterface/matchOverlayTiming";

describe("fullTimeDelayMs", () => {
  it("holds the final score for a fixed real time", () => {
    expect(fullTimeDelayMs(false)).toBe(FULL_TIME_MS);
  });

  it("holds it longer after a shootout", () => {
    expect(fullTimeDelayMs(true)).toBe(FULL_TIME_PENALTIES_MS);
    expect(FULL_TIME_PENALTIES_MS).toBeGreaterThan(FULL_TIME_MS);
  });
});
