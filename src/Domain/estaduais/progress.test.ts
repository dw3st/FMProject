import { describe, expect, test } from "bun:test";
import { generateEstadual } from "@/Domain/estaduais/generate";
import { estadualDates } from "@/Domain/estaduais/dates";
import { advanceEstadual, type EstadualEvent } from "@/Domain/estaduais/progress";
import { estadualFinalOrder } from "@/Domain/estaduais/finalOrder";
import type { Fixture, LeagueSeasonMeta } from "@/types/calendarTypes";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `c${i + 1}`);
const dates = estadualDates(2027, new Set(), new Set())!;
const num = (id: string) => Number(id.slice(1));

/** Lower number wins 1–0 unless `override` gives the fixture's result. */
type Override = (f: Fixture) => Partial<Fixture> | null;

function run(n: number, override: Override = () => null, stopAfter = Infinity) {
  const { meta: m0, rounds } = generateEstadual({ state: "SP", year: 2027, clubIds: ids(n), dates, shuffleKey: "t" });
  let meta: LeagueSeasonMeta = m0;
  const byRound = new Map<number, Fixture[]>(rounds.map((r) => [r.round, r.fixtures]));
  const events: { round: number; ev: EstadualEvent }[] = [];
  const dateAdds: Record<string, number[]> = {};
  for (let r = 1; r <= meta.totalRounds && r <= stopAfter; r++) {
    const fx = byRound.get(r)!;
    if (fx.length === 0) break;
    byRound.set(r, fx.map((f) => {
      const o = override(f);
      if (o) return { ...f, played: true, ...o } as Fixture;
      const homeWins = num(f.home) < num(f.away);
      return { ...f, played: true, result: homeWins ? { home: 1, away: 0 } : { home: 0, away: 1 } };
    }));
    const adv = advanceEstadual(meta, byRound, r);
    if (!adv) continue;
    meta = adv.meta;
    for (const w of adv.writes) byRound.set(w.round, w.fixtures);
    for (const [d, rs] of Object.entries(adv.dateIndexAdds)) (dateAdds[d] ??= []).push(...rs);
    for (const ev of adv.events) events.push({ round: r, ev });
  }
  return { meta, byRound, events, dateAdds, all: [...byRound.values()].flat() };
}

describe("advanceEstadual, 8 clubs", () => {
  test("semis after round 7, aggregate after leg 1, final after leg 2, champion", () => {
    const { meta, byRound, events, dateAdds, all } = run(8);
    expect(events.map((e) => [e.round, e.ev.kind])).toEqual([[7, "drawn"], [9, "drawn"], [11, "champion"]]);
    const sf1 = byRound.get(8)!;
    expect(sf1.map((f) => [f.home, f.away])).toEqual([["c4", "c1"], ["c3", "c2"]]);
    expect(byRound.get(9)!.every((f) => f.aggregate)).toBe(true);
    expect(byRound.get(9)![0]!.aggregate).toEqual({ home: 1, away: 0 });
    expect(byRound.get(10)!.map((f) => [f.home, f.away])).toEqual([["c2", "c1"]]);
    const st = meta.state!;
    expect(st.semifinalists).toEqual(["c1", "c2", "c3", "c4"]);
    expect(st.finalists).toEqual(["c1", "c2"]);
    expect(st.championId).toBe("c1");
    expect(events.at(-1)!.ev).toEqual({ kind: "champion", squadId: "c1", runnerUp: "c2" });
    expect(Object.keys(dateAdds).sort()).toEqual(dates.slice(-4));
    const order = estadualFinalOrder(st, all);
    expect(order.slice(0, 4)).toEqual(["c1", "c2", "c3", "c4"]);
    expect([...order].sort()).toEqual(ids(8).sort());
  });

  test("level aggregate decided by penalties goes to the penalty winner", () => {
    const { meta } = run(8, (f) => {
      if (f.tieId?.endsWith("sf_2") && f.leg === 1) return { result: { home: 1, away: 0 } }; // c3 1–0 c2
      if (f.tieId?.endsWith("sf_2") && f.leg === 2) {
        return { result: { home: 1, away: 0 }, decider: { extraTime: { home: 0, away: 0 }, penalties: { home: 3, away: 4 } } };
      }
      return null;
    });
    expect(meta.state!.finalists).toEqual(["c1", "c3"]);
    expect(meta.state!.championId).toBe("c1");
  });

  test("undecided level tie gives an event and no final", () => {
    const { meta, events } = run(8, (f) => {
      if (f.tieId?.endsWith("sf_2")) return { result: { home: 1, away: 0 } };
      return null;
    }, 9);
    expect(events.at(-1)!.ev.kind).toBe("undecidedTie");
    expect(meta.state!.stages[2]!.drawn).toBe(false);
  });

  test("final order before the knockout is the table", () => {
    const { meta, all } = run(8, () => null, 7);
    expect(estadualFinalOrder({ ...meta.state!, semifinalists: [] }, all)).toEqual(ids(8));
  });
});

describe("advanceEstadual, 16 clubs", () => {
  test("A1 × B2 and B1 × A2, champion, every club once", () => {
    const { meta, byRound, all } = run(16);
    expect(byRound.get(8)!.map((f) => [f.home, f.away])).toEqual([["c3", "c1"], ["c4", "c2"]]);
    const st = meta.state!;
    expect(st.championId).toBe("c1");
    const order = estadualFinalOrder(st, all);
    expect(order.slice(0, 4)).toEqual(["c1", "c2", "c3", "c4"]);
    expect(new Set(order).size).toBe(16);
    expect(order).toHaveLength(16);
  });
});
