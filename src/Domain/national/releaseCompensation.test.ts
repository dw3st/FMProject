import { describe, expect, test } from "bun:test";
import { releaseCompensation, releasePerDay } from "@/Domain/national/releaseCompensation";

describe("national-team release compensation", () => {
  test("only tournaments pay, per day, both ends included", () => {
    expect(releasePerDay(undefined)).toBe(0);
    expect(releasePerDay("friendlies_2028")).toBe(0);
    expect(releaseCompensation("wc_2030", "2030-06-01", "2030-06-10")).toBe(100_000);
    expect(releaseCompensation("euro_2028", "2028-06-01", "2028-06-01")).toBe(8_000);
    expect(releaseCompensation("copa_2028", "2028-06-01", "2028-06-05")).toBe(30_000);
    expect(releaseCompensation(undefined, "2028-03-21", "2028-03-29")).toBe(0);
  });
});
