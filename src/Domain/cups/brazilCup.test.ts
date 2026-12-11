import { describe, expect, test } from "bun:test";
import type { CupStage, Fixture, LeagueSeasonMeta, RoundFixtures } from "@/types/calendarTypes";
import {
  brazilCupChampion, brazilCupDates, brazilCupEntrants, cupReadyToRoll, cupTieOutcome, drawNextBrazilStage, generateBrazilCup,
  type BrazilCupClubs,
} from "@/Domain/cups/brazilCup";
import { addDays, daysBetween } from "@/Domain/dates";

const ids = (p: string, n: number) => Array.from({ length: n }, (_, i) => `${p}${String(i + 1).padStart(3, "0")}`);

const CLUBS: BrazilCupClubs = {
  serieA: ids("a", 20),
  serieB: ids("b", 20),
  serieC: ids("c", 20),
  others: ids("o", 96),
};

const TIERS: Record<string, number> = Object.fromEntries([
  ...CLUBS.serieA.map((id) => [id, 1]),
  ...CLUBS.serieB.map((id) => [id, 2]),
  ...CLUBS.serieC.map((id) => [id, 3]),
  ...CLUBS.others.map((id) => [id, 4]),
]);

function range(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

const BLOCKED = new Set([...range("2027-03-22", "2027-03-30"), ...range("2027-09-06", "2027-09-14")]);

function generate(seedKey = "save:2027:Brazil") {
  return generateBrazilCup({ year: 2027, clubs: CLUBS, tiers: TIERS, busyDates: new Set(), blockedDates: BLOCKED, seedKey })!;
}

/** Home team wins every game; two-leg: leg 1 2-0, leg 2 1-0 (leg 1 host goes through). */
function playAll(fixtures: Fixture[]): Fixture[] {
  return fixtures.map((f) => ({ ...f, played: true, result: f.leg === 1 ? { home: 2, away: 0 } : { home: 1, away: 0 } }));
}

describe("brazilCupEntrants", () => {
  test("ranks 5–68 of the others play phase 1, 1–4 are invited", () => {
    const e = brazilCupEntrants(CLUBS);
    expect(e.phase1).toHaveLength(64);
    expect(e.invited).toEqual(CLUBS.others.slice(0, 4));
    expect(e.phase1).toEqual(CLUBS.others.slice(4, 68));
    const left = CLUBS.others.filter((id) => !e.phase1.includes(id) && !e.invited.includes(id));
    expect(left).toHaveLength(28);
  });
});

describe("brazilCupDates", () => {
  test("13 dates, the CBF's fixed ones, never blocked, legs a week apart", () => {
    const d = brazilCupDates(2027, new Set(), BLOCKED);
    expect(d).toHaveLength(13);
    expect(d[0]).toBe("2027-01-06");
    expect(d[4]).toBe("2027-02-24");
    expect(d[12]).toBe("2027-12-05");
    for (let i = 1; i < d.length; i++) expect(d[i]! > d[i - 1]!).toBe(true);
    for (const x of d) expect(BLOCKED.has(x)).toBe(false);
    for (const [l1, l2] of [[4, 5], [6, 7], [8, 9], [10, 11]] as const) {
      expect(daysBetween(d[l1]!, d[l2]!)).toBeGreaterThanOrEqual(7);
    }
    for (let i = 1; i <= 3; i++) expect(d[i]! < "2027-02-24").toBe(true);
  });

  test("a fixed date on a blocked day moves to the nearest free day", () => {
    const d = brazilCupDates(2027, new Set(), new Set(["2027-02-24"]));
    expect(d[4]).not.toBe("2027-02-24");
    expect(Math.abs(daysBetween("2027-02-24", d[4]!))).toBe(1);
  });

  test("avoids busy days when it can", () => {
    const busy = new Set(range("2027-01-10", "2027-02-20").filter((x) => new Date(`${x}T00:00:00Z`).getUTCDay() === 3));
    const d = brazilCupDates(2027, busy, new Set());
    for (const x of d.slice(1, 4)) expect(busy.has(x)).toBe(false);
  });
});

describe("generateBrazilCup", () => {
  test("stage 1 drawn, 13 rounds, dates", () => {
    const r = generate();
    const cup = r.meta.cup!;
    expect(r.meta.leagueSlug).toBe("cup_brazil");
    expect(r.meta.kind).toBe("cup");
    expect(cup.format).toBe("brazil");
    expect(cup.country).toBe("Brazil");
    expect(r.rounds.map((x) => x.round)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1));
    expect(r.rounds[0]!.fixtures).toHaveLength(32);
    for (const f of r.rounds[0]!.fixtures) {
      expect(f.date).toBe("2027-01-06");
      expect(f.knockout).toBe(true);
    }
    for (const x of r.rounds.slice(1)) expect(x.fixtures).toHaveLength(0);
    expect(cup.stages.map((s) => s.name)).toEqual(["phase1", "phase2", "phase3", "phase4", "r32", "r16", "qf", "sf", "final"]);
    expect(cup.stages.filter((s) => s.drawn).map((s) => s.name)).toEqual(["phase1"]);
    const r32 = cup.stages.find((s) => s.name === "r32")!;
    expect(r32.rounds).toEqual([5, 6]);
    expect(r32.dates![0]).toBe("2027-02-24");
    expect(cup.stages.at(-1)!.date).toBe("2027-12-05");
    expect(cup.entries![2]).toEqual([...CLUBS.serieC, ...CLUBS.others.slice(0, 4)]);
    expect(cup.entries![3]).toEqual(CLUBS.serieB);
    expect(cup.entries![5]).toEqual(CLUBS.serieA);
  });

  test("deterministic", () => {
    expect(generate()).toEqual(generate());
  });
});

describe("drawNextBrazilStage", () => {
  test("full chain to a champion", () => {
    const gen = generate();
    let meta: LeagueSeasonMeta = gen.meta;
    const rounds = new Map<number, Fixture[]>(gen.rounds.map((r) => [r.round, r.fixtures]));
    const firstAppearance = new Map<string, string>();
    const note = (stage: string, fs: Fixture[]) => {
      for (const f of fs) for (const id of [f.home, f.away]) if (!firstAppearance.has(id)) firstAppearance.set(id, stage);
    };
    note("phase1", rounds.get(1)!);

    const expected: Record<number, { name: string; fixtures: number }> = {
      2: { name: "phase2", fixtures: 28 }, 3: { name: "phase3", fixtures: 24 }, 4: { name: "phase4", fixtures: 12 },
      5: { name: "r32", fixtures: 16 }, 7: { name: "r16", fixtures: 8 }, 9: { name: "qf", fixtures: 4 },
      11: { name: "sf", fixtures: 2 }, 13: { name: "final", fixtures: 1 },
    };

    for (let round = 1; round <= 12; round++) {
      const played = playAll(rounds.get(round)!);
      rounds.set(round, played);
      const res = drawNextBrazilStage(meta, round, played, "save:2027:Brazil", rounds.get(round - 1));
      const exp = expected[round + 1];
      if (!exp) {
        expect(res).toBeNull(); // leg 1 of a two-leg stage
        continue;
      }
      expect(res).not.toBeNull();
      meta = res!.meta;
      const stage = meta.cup!.stages.find((s) => s.round === round + 1)!;
      expect(stage.name).toBe(exp.name as typeof stage.name);
      expect(stage.drawn).toBe(true);
      const first = res!.rounds.find((r: RoundFixtures) => r.round === round + 1)!;
      expect(first.fixtures).toHaveLength(exp.fixtures);
      note(exp.name, first.fixtures);
      for (const r of res!.rounds) rounds.set(r.round, r.fixtures);
      if (stage.rounds) {
        const leg2 = res!.rounds.find((r) => r.round === stage.rounds![1])!;
        expect(leg2.fixtures).toHaveLength(exp.fixtures);
        for (const f of leg2.fixtures) {
          expect(f.tieId).toBeDefined();
          expect(f.knockout).toBe(true);
          expect(f.leg).toBe(2);
        }
        for (const f of first.fixtures) {
          expect(f.tieId).toBeDefined();
          expect(f.leg).toBe(1);
        }
      }
      if (exp.name === "final") expect(first.fixtures[0]!.neutral).toBe(true);
    }

    const final = playAll(rounds.get(13)!);
    expect(drawNextBrazilStage(meta, 13, final, "save:2027:Brazil", rounds.get(12))).toBeNull();
    expect(brazilCupChampion(meta, final)).toBe(final[0]!.home);

    for (const id of CLUBS.serieA) expect(firstAppearance.get(id)).toBe("r32");
    for (const id of CLUBS.serieB) expect(firstAppearance.get(id)).toBe("phase3");
    for (const id of CLUBS.serieC) expect(firstAppearance.get(id)).toBe("phase2");
  });

  test("incomplete stage → null", () => {
    const gen = generate();
    expect(drawNextBrazilStage(gen.meta, 1, gen.rounds[0]!.fixtures, "k")).toBeNull();
  });

  test("unplayed final → no champion", () => {
    expect(brazilCupChampion(generate().meta, [])).toBeNull();
  });
});

describe("Copa do Brasil: tie outcome and rollover", () => {
  const leg = (round: number, home: string, away: string, h: number, a: number, extra: Partial<Fixture> = {}): Fixture => ({
    id: `f${round}`, date: "2027-03-01", competition: "cup_brazil", round, home, away, played: true,
    result: { home: h, away: a }, tieId: "t1", leg: round % 2 === 1 ? 1 : 2, ...extra,
  } as Fixture);
  const twoLeg = { round: 5, rounds: [5, 6], name: "r32", date: "2027-03-01", entrants: [], drawn: true } as unknown as CupStage;
  const single = { round: 2, name: "phase2", date: "2027-02-01", entrants: [], drawn: true } as CupStage;

  test("a first leg never decides; the second leg decides on aggregate", () => {
    const l1 = leg(5, "a", "b", 2, 0);
    const l2 = leg(6, "b", "a", 1, 0);
    expect(cupTieOutcome(twoLeg, l1)).toBeNull();
    expect(cupTieOutcome(twoLeg, l2, l1)).toEqual({ winner: "a", loser: "b" });
    expect(cupTieOutcome(twoLeg, l2)).toBeNull();
  });

  test("a single-leg stage decides by the fixture", () => {
    expect(cupTieOutcome(single, leg(2, "a", "b", 0, 1))).toEqual({ winner: "b", loser: "a" });
  });

  test("the Copa do Brasil waits for its champion or its last date", () => {
    const meta = { end: "2027-12-05", cup: { format: "brazil", championId: null } } as unknown as LeagueSeasonMeta;
    expect(cupReadyToRoll(meta, "2027-12-02")).toBe(false);
    expect(cupReadyToRoll(meta, "2027-12-06")).toBe(true);
    expect(cupReadyToRoll({ ...meta, cup: { ...meta.cup!, championId: "x" } }, "2027-12-02")).toBe(true);
    expect(cupReadyToRoll({ end: "2027-05-01", cup: { championId: null } } as unknown as LeagueSeasonMeta, "2027-01-01")).toBe(true);
  });
});
