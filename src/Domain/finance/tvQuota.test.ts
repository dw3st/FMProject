import { describe, expect, test } from "bun:test";
import { promotedTv, tvAfterQuota, tvQuotaOf } from "@/Domain/finance/tvQuota";

describe("tv quota", () => {
  const league = [10, 50, 30, 40, 20];
  test("the quota of a place is the league's TV ranked there", () => {
    expect(tvQuotaOf(league, 1)).toBe(50);
    expect(tvQuotaOf(league, 3)).toBe(30);
    expect(tvQuotaOf(league, 9)).toBe(10);
    expect(tvQuotaOf([], 1)).toBeNull();
  });
  test("a club moves part of the way toward its quota, both ways", () => {
    expect(tvAfterQuota(10, 50)).toBe(26);
    expect(tvAfterQuota(50, 10)).toBe(34);
    expect(tvAfterQuota(30, null)).toBe(30);
  });
  test("a promoted club gets at least the floor of the staying clubs", () => {
    expect(promotedTv(5, [20, 30])).toBe(16);
    expect(promotedTv(25, [20, 30])).toBe(25);
    expect(promotedTv(5, [])).toBe(5);
  });
});
