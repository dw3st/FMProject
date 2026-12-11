import { describe, expect, test } from "bun:test";
import { buildSeasonCalendar } from "@/Domain/season/buildSeasonCalendar";

const base = { slug: "x", seasonStartMMDD: "02-05", seasonEndMMDD: "11-23", crossYear: false, matchDays: [3, 6, 0], baseWeekOffset: 0 };
const ids = Array.from({ length: 12 }, (_, i) => `c${i}`);

describe("buildSeasonCalendar", () => {
  test("round robin by default", () => {
    const r = buildSeasonCalendar(base, ids, 2027, { shuffleKey: "k" });
    expect(r.meta.format).toBeUndefined();
    expect(r.meta.totalRounds).toBe(22);
  });
  test("groups-knockout when the config says so", () => {
    const r = buildSeasonCalendar({ ...base, format: "groups_knockout" }, ids, 2027, { shuffleKey: "k" });
    expect(r.meta.format).toBe("groups_knockout");
    expect(r.meta.groupsKnockout!.groups).toHaveLength(2);
  });
  test("a pool league has no rounds", () => {
    const r = buildSeasonCalendar({ ...base, format: "pool" }, ids, 2027, { shuffleKey: "k" });
    expect(r.meta.format).toBe("pool");
    expect(r.meta.totalRounds).toBe(0);
    expect(r.meta.start).toBe("2027-02-05");
    expect(r.meta.end).toBe("2027-11-23");
    expect(r.rounds).toEqual([]);
    expect(r.dateIndex).toEqual({});
  });
});
