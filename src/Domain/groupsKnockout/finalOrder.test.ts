import { describe, expect, test } from "bun:test";
import { groupsKnockoutFinalOrder, reorderRows } from "@/Domain/groupsKnockout/finalOrder";
import type { GroupsKnockoutMeta } from "@/types/calendarTypes";
import type { StandingRow } from "@/types/playerTypes";

describe("groupsKnockoutFinalOrder", () => {
  test("champion, runner-up, semifinal losers by seed, then the rest", () => {
    const meta: GroupsKnockoutMeta = {
      groups: [{ name: "A", clubs: ["a", "b", "c", "d", "e", "f"] }], groupRounds: [1], stages: [],
      seeds: { a: 3, b: 1, c: 2, d: 4 }, semifinalists: ["a", "b", "c", "d"], finalists: ["a", "c"], championId: "c",
    };
    const order = groupsKnockoutFinalOrder(meta, [], () => 0);
    expect(order.slice(0, 4)).toEqual(["c", "a", "b", "d"]);
    expect(order).toHaveLength(6);
  });

  test("nothing played → by level", () => {
    const meta: GroupsKnockoutMeta = {
      groups: [{ name: "A", clubs: ["a", "b", "c"] }], groupRounds: [1], stages: [], seeds: {},
      semifinalists: [], finalists: [], championId: null,
    };
    const level: Record<string, number> = { a: 1, b: 3, c: 2 };
    expect(groupsKnockoutFinalOrder(meta, [], (id) => level[id]!)).toEqual(["b", "c", "a"]);
  });
});

describe("reorderRows", () => {
  test("rows follow the order; unknown ids dropped", () => {
    const row = (squadId: string) => ({ squadId } as StandingRow);
    expect(reorderRows([row("a"), row("b"), row("c")], ["c", "a", "b", "z"]).map((r) => r.squadId)).toEqual(["c", "a", "b"]);
  });
});
