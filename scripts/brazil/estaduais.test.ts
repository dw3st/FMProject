import { describe, expect, test } from "bun:test";
import { POOL_LEVEL_SHARE, lineLevelsPool, poolFinances } from "@/../scripts/brazil/estaduais";
import { tierIncomeRatio } from "@/Domain/advanceDay/tierFinances";

describe("lineLevelsPool", () => {
  test("0.85 × the Série D line", () => {
    expect(POOL_LEVEL_SHARE).toBe(0.85);
    expect(lineLevelsPool({ GK: 1, Defender: 2, Midfielder: 1.2, Forward: 0.8 }))
      .toEqual({ GK: 0.85, Defender: 1.7, Midfielder: 1.02, Forward: 0.68 });
  });
});

describe("poolFinances", () => {
  test("0.8 × Série D minimum × 0.4", () => {
    expect(tierIncomeRatio(4, 5)).toBeCloseTo(0.4, 6);
    const f = poolFinances({ broadcasting: 100000, commercial: 50000, budget: 20000, followers: 10000, score: 12 });
    expect(f).toEqual({ score: 12, broadcasting: 32000, commercial: 16000, total: 48000, budget: 6400, followers: 3200 });
  });
});
