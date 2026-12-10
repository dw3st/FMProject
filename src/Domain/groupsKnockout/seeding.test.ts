import { describe, expect, test } from "bun:test";
import { bracketSlotOrder, rankQualifiers } from "@/Domain/groupsKnockout/seeding";
import { groupTable } from "@/Domain/continental/groupTable";
import type { Fixture } from "@/types/calendarTypes";

const played = (home: string, away: string, h: number, a: number, round = 1): Fixture => ({
  id: `${home}-${away}-${round}`, date: "2027-03-01", competition: "x", round, home, away, played: true,
  result: { home: h, away: a },
});

describe("bracketSlotOrder", () => {
  test("standard order for 8", () => {
    expect(bracketSlotOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
  });
  test("64 slots, each seed once, 1 and 2 in opposite halves", () => {
    const o = bracketSlotOrder(64);
    expect(new Set(o).size).toBe(64);
    expect(o.indexOf(1) < 32).toBe(true);
    expect(o.indexOf(2) >= 32).toBe(true);
    expect(o.slice(0, 2)).toEqual([1, 64]);
  });
});

describe("rankQualifiers", () => {
  test("group winners first, then by points; top `qualify` of each group", () => {
    const groups = [{ name: "A", clubs: ["a1", "a2", "a3"] }, { name: "B", clubs: ["b1", "b2", "b3"] }];
    const fixtures = [
      played("a1", "a2", 3, 0), played("a1", "a3", 1, 0), played("a2", "a3", 2, 2),
      played("b1", "b2", 1, 1), played("b1", "b3", 5, 0), played("b2", "b3", 0, 1),
    ];
    const seeds = rankQualifiers(groups, fixtures, 2);
    const tA = groupTable(groups[0]!.clubs, fixtures);
    const tB = groupTable(groups[1]!.clubs, fixtures);
    expect(seeds.slice(0, 2)).toEqual(["a1", "b1"]); // winners, a1 has more points
    expect(seeds.slice(2)).toEqual([tB[1]!.squadId, tA[1]!.squadId].sort((x, y) => {
      const rx = [...tA, ...tB].find((r) => r.squadId === x)!;
      const ry = [...tA, ...tB].find((r) => r.squadId === y)!;
      return ry.pts - rx.pts || ry.gd - rx.gd || ry.gf - rx.gf || x.localeCompare(y);
    }));
    expect(seeds).toHaveLength(4);
  });
});
