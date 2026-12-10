import { describe, expect, test } from "bun:test";
import { drawRegionalGroups, STATE_ORDER } from "@/Domain/groupsKnockout/groupsDraw";

const ids = Array.from({ length: 96 }, (_, i) => `c${i}`);
const stateOf = (id: string) => STATE_ORDER[Number(id.slice(1)) % STATE_ORDER.length]!;

describe("drawRegionalGroups", () => {
  test("16 groups of 6, every club once", () => {
    const groups = drawRegionalGroups(ids, stateOf, 6, "s:2027");
    expect(groups).toHaveLength(16);
    expect(groups.every((g) => g.clubs.length === 6)).toBe(true);
    expect(new Set(groups.flatMap((g) => g.clubs)).size).toBe(96);
    expect(groups[0]!.name).toBe("A");
    expect(groups[15]!.name).toBe("P");
  });

  test("deterministic per key, different across seasons", () => {
    const a = drawRegionalGroups(ids, stateOf, 6, "s:2027");
    expect(drawRegionalGroups(ids, stateOf, 6, "s:2027")).toEqual(a);
    expect(drawRegionalGroups(ids, stateOf, 6, "s:2028")).not.toEqual(a);
  });

  test("states follow the path: group A starts in the north, group P ends in the south", () => {
    const groups = drawRegionalGroups(ids, stateOf, 6, "s:2027");
    const first = STATE_ORDER.indexOf(stateOf(groups[0]!.clubs[0]!));
    const last = STATE_ORDER.indexOf(stateOf(groups[15]!.clubs[5]!));
    expect(first).toBeLessThan(last);
  });

  test("an unknown state goes to the end", () => {
    const groups = drawRegionalGroups([...ids.slice(0, 95), "zz"], (id) => (id === "zz" ? "" : stateOf(id)), 6, "k");
    expect(groups[15]!.clubs.at(-1)).toBe("zz");
  });

  test("throws when the count is not a multiple of the group size", () => {
    expect(() => drawRegionalGroups(ids.slice(0, 95), stateOf, 6, "k")).toThrow();
  });
});
