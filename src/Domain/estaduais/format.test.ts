import { describe, expect, test } from "bun:test";
import { estadualFormat } from "@/Domain/estaduais/format";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `c${i + 1}`);

describe("estadualFormat", () => {
  test("8 clubs: one league of 7 rounds", () => {
    const f = estadualFormat(ids(8));
    expect(f.format).toBe("league");
    expect(f.firstRounds).toBe(7);
    expect(f.groups).toEqual([ids(8)]);
  });
  test("16 clubs: two balanced groups of 8", () => {
    const f = estadualFormat(ids(16));
    expect(f.format).toBe("groups");
    expect(f.groups.map((g) => g.length)).toEqual([8, 8]);
    expect(f.firstRounds).toBe(7);
    expect(f.groups[0]!.slice(0, 2)).toEqual(["c1", "c4"]);
    expect(f.groups[1]!.slice(0, 2)).toEqual(["c2", "c3"]);
  });
  test("10 clubs: two groups of 5", () => {
    const f = estadualFormat(ids(10));
    expect(f.groups.map((g) => g.length)).toEqual([5, 5]);
    expect(f.firstRounds).toBe(5);
  });
  test("18 clubs: groups of 9 need 9 rounds (documented overflow)", () => {
    const f = estadualFormat(ids(18));
    expect(f.groups.map((g) => g.length)).toEqual([9, 9]);
    expect(f.firstRounds).toBe(9);
  });
});
