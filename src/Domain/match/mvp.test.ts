import { describe, expect, test } from "bun:test";
import { matchMvp } from "@/Domain/match/mvp";
import type { MatchPlayerStats } from "@/types/dayLogTypes";

const st = (goals = 0, assists = 0) => ({ goals, assists } as unknown as MatchPlayerStats);

describe("matchMvp", () => {
  test("highest rating wins", () => {
    expect(matchMvp({ a: 7.1, b: 8.2, c: 6 }, { a: st(), b: st(), c: st() })).toBe("b");
  });
  test("tie goes to goals, then assists, then id", () => {
    expect(matchMvp({ a: 8, b: 8 }, { a: st(0), b: st(1) })).toBe("b");
    expect(matchMvp({ a: 8, b: 8 }, { a: st(1, 1), b: st(1) })).toBe("a");
    expect(matchMvp({ b: 8, a: 8 }, { a: st(), b: st() })).toBe("a");
  });
  test("ignores players without a stat row; null with nobody", () => {
    expect(matchMvp({ a: 9, b: 7 }, { b: st() })).toBe("b");
    expect(matchMvp({}, {})).toBeNull();
  });
});
