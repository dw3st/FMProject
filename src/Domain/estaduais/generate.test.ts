import { describe, expect, test } from "bun:test";
import { generateEstadual } from "@/Domain/estaduais/generate";
import { estadualDates } from "@/Domain/estaduais/dates";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `c${i + 1}`);
const dates = estadualDates(2027, new Set(), new Set())!;
const gen = (n: number, key = "k") => generateEstadual({ state: "SP", year: 2027, clubIds: ids(n), dates, shuffleKey: key });

describe("generateEstadual", () => {
  test("8 clubs: 7 rounds of 4, everyone meets once", () => {
    const { meta, rounds, dateIndex } = gen(8);
    const first = rounds.filter((r) => r.round <= 7);
    expect(first.map((r) => r.fixtures.length)).toEqual([4, 4, 4, 4, 4, 4, 4]);
    const pairs = new Set(first.flatMap((r) => r.fixtures.map((f) => [f.home, f.away].sort().join("|"))));
    expect(pairs.size).toBe(28);
    expect(meta.totalRounds).toBe(11);
    expect(meta.kind).toBe("state");
    expect(meta.leagueSlug).toBe("est_sp");
    expect(meta.state!.format).toBe("league");
    const [, sf, fin] = meta.state!.stages;
    expect(sf!.rounds).toEqual([8, 9]);
    expect(fin!.rounds).toEqual([10, 11]);
    expect([...sf!.dates, ...fin!.dates]).toEqual(dates.slice(-4));
    expect(Object.keys(dateIndex)).toHaveLength(7);
    expect(rounds.filter((r) => r.round > 7).every((r) => r.fixtures.length === 0)).toBe(true);
    expect(rounds.find((r) => r.round === 3)!.fixtures.every((f) => f.date === dates[2])).toBe(true);
  });

  test("16 clubs: 7 rounds of 8, no cross-group game", () => {
    const { meta, rounds } = gen(16);
    const first = rounds.filter((r) => r.round <= 7);
    expect(first.map((r) => r.fixtures.length)).toEqual([8, 8, 8, 8, 8, 8, 8]);
    const [a, b] = meta.state!.groups;
    expect(a!.name).toBe("A");
    const groupOf = (id: string) => (a!.clubs.includes(id) ? "A" : b!.clubs.includes(id) ? "B" : "?");
    for (const f of first.flatMap((r) => r.fixtures)) expect(groupOf(f.home)).toBe(groupOf(f.away));
    expect(meta.totalRounds).toBe(11);
  });

  test("10 clubs: 5 first rounds, knockout on the last 4 dates", () => {
    const { meta, dateIndex } = gen(10);
    expect(meta.totalRounds).toBe(9);
    expect(meta.state!.stages[1]!.dates).toEqual(dates.slice(7, 9));
    expect(Object.keys(dateIndex)).toHaveLength(5);
  });

  test("same shuffle key, same calendar", () => {
    expect(gen(8, "x")).toEqual(gen(8, "x"));
  });
});
