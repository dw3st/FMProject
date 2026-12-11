import { describe, expect, test } from "bun:test";
import { buildGroupsKnockoutSeason } from "@/Domain/groupsKnockout/season";
import { STATE_ORDER } from "@/Domain/groupsKnockout/groupsDraw";
import { countryBlockedDays } from "@/Domain/national/fifaCalendar";
import type { LeagueScheduleConfig } from "@/Domain/season/leagueScheduleConfig";

const config: LeagueScheduleConfig = {
  slug: "brazil_serie_d", seasonStartMMDD: "04-04", seasonEndMMDD: "09-12", crossYear: false,
  matchDays: [3, 6, 0], baseWeekOffset: 2, format: "groups_knockout",
};
const ids = Array.from({ length: 96 }, (_, i) => `c${i}`);
const stateOf = (id: string) => STATE_ORDER[Number(id.slice(1)) % STATE_ORDER.length]!;

describe("buildGroupsKnockoutSeason", () => {
  const res = buildGroupsKnockoutSeason(config, ids, 2027, { stateOf, shuffleKey: "save:brazil_serie_d:2027" });
  const gk = res.meta.groupsKnockout!;

  test("22 rounds: 10 of groups, 12 of knockout", () => {
    expect(res.meta.totalRounds).toBe(22);
    expect(res.meta.format).toBe("groups_knockout");
    expect(gk.groupRounds).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(gk.stages.map((s) => s.name)).toEqual(["r64", "r32", "r16", "qf", "sf", "final"]);
    expect(gk.stages[0]!.rounds).toEqual([11, 12]);
    expect(gk.stages[5]!.rounds).toEqual([21, 22]);
    expect(gk.stages.every((s) => !s.drawn)).toBe(true);
  });

  test("each group round has 48 games, each club plays every group mate twice", () => {
    for (let r = 1; r <= 10; r++) expect(res.rounds[r - 1]!.fixtures).toHaveLength(48);
    const games = res.rounds.slice(0, 10).flatMap((r) => r.fixtures);
    for (const g of gk.groups) {
      for (const a of g.clubs) {
        const mine = games.filter((f) => f.home === a || f.away === a);
        expect(mine).toHaveLength(10);
        expect(mine.every((f) => g.clubs.includes(f.home) && g.clubs.includes(f.away))).toBe(true);
        expect(mine.filter((f) => f.home === a)).toHaveLength(5);
      }
    }
  });

  test("knockout rounds are empty but dated in the index; dates ascend", () => {
    for (let r = 11; r <= 22; r++) expect(res.rounds[r - 1]!.fixtures).toHaveLength(0);
    const dates = [...gk.stages.flatMap((s) => s.dates)];
    expect(Object.values(res.dateIndex).flat().sort((a, b) => a - b)).toEqual(
      Array.from({ length: 22 }, (_, i) => i + 1),
    );
    expect([...dates].sort()).toEqual(dates);
    expect(dates[0]! > res.rounds[9]!.fixtures[0]!.date).toBe(true);
  });

  test("fixtures belong to the league, ids unique", () => {
    const all = res.rounds.flatMap((r) => r.fixtures);
    expect(all.every((f) => f.competition === "brazil_serie_d" && !f.played)).toBe(true);
    expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
  });

  test("the 22 dates fit the CBF window (Apr 4 – Sep 12) around Brazil's blocked days, 3+ days apart", () => {
    const bad: string[] = [];
    for (let year = 2027; year <= 2032; year++) {
      const blocked = countryBlockedDays("Brazil", `${year}-01-01`, `${year}-12-31`);
      const r = buildGroupsKnockoutSeason(config, ids, year, { stateOf, shuffleKey: `s:${year}`, blocked });
      const dates = [
        ...r.rounds.slice(0, 10).map((x) => x.fixtures[0]!.date),
        ...r.meta.groupsKnockout!.stages.flatMap((s) => s.dates),
      ];
      expect(dates).toHaveLength(22);
      let prev = "";
      for (const d of dates) {
        const gap = prev ? (Date.parse(d) - Date.parse(prev)) / 86_400_000 : 99;
        if (d < `${year}-04-04` || d > `${year}-09-12` || blocked.has(d) || gap < 3) bad.push(`${year} ${d}`);
        prev = d;
      }
    }
    expect(bad).toEqual([]);
  });
});
