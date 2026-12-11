import { describe, expect, test } from "bun:test";
import { buildGroupsKnockoutSeason } from "@/Domain/groupsKnockout/season";
import { advanceGroupsKnockout } from "@/Domain/groupsKnockout/progress";
import { STATE_ORDER } from "@/Domain/groupsKnockout/groupsDraw";
import type { Fixture, LeagueSeasonMeta } from "@/types/calendarTypes";

const config = {
  slug: "brazil_serie_d", seasonStartMMDD: "04-04", seasonEndMMDD: "09-12", crossYear: false,
  matchDays: [3, 6, 0], baseWeekOffset: 2, format: "groups_knockout" as const,
};
const ids = Array.from({ length: 96 }, (_, i) => `c${String(i).padStart(2, "0")}`);
const stateOf = (id: string) => STATE_ORDER[Number(id.slice(1)) % STATE_ORDER.length]!;

/** The lower id always wins (2–0 at home, 1–0 away); a tie never needs penalties. */
function playRound(fixtures: Fixture[]): Fixture[] {
  return fixtures.map((f) => ({ ...f, played: true, result: f.home < f.away ? { home: 2, away: 0 } : { home: 0, away: 1 } }));
}

function runSeason() {
  const res = buildGroupsKnockoutSeason(config, ids, 2027, { stateOf, shuffleKey: "k" });
  let meta: LeagueSeasonMeta = res.meta;
  const rounds = new Map(res.rounds.map((r) => [r.round, r.fixtures]));
  for (let r = 1; r <= 22; r++) {
    rounds.set(r, playRound(rounds.get(r)!));
    const out = advanceGroupsKnockout(meta, rounds, r);
    if (out) {
      meta = out.meta;
      for (const w of out.writes) rounds.set(w.round, w.fixtures);
    }
  }
  return { meta, rounds };
}

describe("advanceGroupsKnockout", () => {
  test("a whole season: 64 → 32 → … → champion, 4 semifinalists", () => {
    const { meta, rounds } = runSeason();
    const gk = meta.groupsKnockout!;
    expect(Object.keys(gk.seeds)).toHaveLength(64);
    expect(rounds.get(11)!).toHaveLength(32);
    expect(rounds.get(13)!).toHaveLength(16);
    expect(rounds.get(21)!).toHaveLength(1);
    expect(gk.stages.every((s) => s.drawn)).toBe(true);
    expect(gk.semifinalists).toHaveLength(4);
    expect(gk.finalists).toHaveLength(2);
    expect(gk.finalists.every((c) => gk.semifinalists.includes(c))).toBe(true);
    expect(gk.finalists).toContain(gk.championId!);
  });

  test("leg 2 carries the aggregate of leg 1; better seed hosts leg 2", () => {
    const { meta, rounds } = runSeason();
    const seeds = meta.groupsKnockout!.seeds;
    for (const f of rounds.get(12)!) {
      expect(f.aggregate).toBeDefined();
      expect(f.knockout).toBe(true);
      expect(seeds[f.home]!).toBeLessThan(seeds[f.away]!);
    }
  });

  test("nothing happens before the last group round", () => {
    const res = buildGroupsKnockoutSeason(config, ids, 2027, { stateOf, shuffleKey: "k" });
    const rounds = new Map(res.rounds.map((r) => [r.round, r.fixtures]));
    rounds.set(1, playRound(rounds.get(1)!));
    expect(advanceGroupsKnockout(res.meta, rounds, 1)).toBeNull();
  });

  test("an undecided tie (level, no penalties) stops with an event", () => {
    const res = buildGroupsKnockoutSeason(config, ids, 2027, { stateOf, shuffleKey: "k" });
    let meta = res.meta;
    const rounds = new Map(res.rounds.map((r) => [r.round, r.fixtures]));
    for (let r = 1; r <= 11; r++) {
      rounds.set(r, playRound(rounds.get(r)!));
      const out = advanceGroupsKnockout(meta, rounds, r);
      if (out) { meta = out.meta; for (const w of out.writes) rounds.set(w.round, w.fixtures); }
    }
    // Leg 2 repeats leg 1's score with the hosts swapped → aggregate level, no decider.
    const leg1 = new Map(rounds.get(11)!.map((f) => [f.tieId, f]));
    rounds.set(12, rounds.get(12)!.map((f) => {
      const l1 = leg1.get(f.tieId)!;
      return { ...f, played: true, result: { home: l1.result!.home, away: l1.result!.away } };
    }));
    const out = advanceGroupsKnockout(meta, rounds, 12)!;
    expect(out.events.some((e) => e.kind === "undecidedTie")).toBe(true);
    expect(out.meta.groupsKnockout!.stages[1]!.drawn).toBe(false);
  });

  test("leg 1 done but leg 2 not loaded: no empty round written", () => {
    const res = buildGroupsKnockoutSeason(config, ids, 2027, { stateOf, shuffleKey: "k" });
    let meta = res.meta;
    const rounds = new Map(res.rounds.map((r) => [r.round, r.fixtures]));
    for (let r = 1; r <= 10; r++) {
      rounds.set(r, playRound(rounds.get(r)!));
      const out = advanceGroupsKnockout(meta, rounds, r);
      if (out) { meta = out.meta; for (const w of out.writes) rounds.set(w.round, w.fixtures); }
    }
    rounds.set(11, playRound(rounds.get(11)!));
    rounds.delete(12);
    const out = advanceGroupsKnockout(meta, rounds, 11)!;
    expect(out.writes.some((w) => w.round === 12)).toBe(false);
    rounds.set(12, []);
    expect(advanceGroupsKnockout(meta, rounds, 11)!.writes).toHaveLength(0);
  });
});
