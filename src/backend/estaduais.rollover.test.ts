/**
 * The Série D ↔ estaduais pool exchange at the Brazil rollover (pure: final orders → `planCountryRollover`), and the
 * pool order read from a save (`poolRolloverOrder` on a stub service).
 */
import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pyramids from "@/example_data/pyramids.json";
import { groupsKnockoutFinalOrder, reorderRows } from "@/Domain/groupsKnockout/finalOrder";
import { planCountryRollover, type RolloverUnit } from "@/Domain/season/countryRollover";
import { poolFinalOrder } from "@/Domain/estaduais/poolOrder";
import { ESTADUAIS } from "@/Domain/estaduais/config";
import { estadualSlugOf } from "@/Domain/estaduais/ids";
import { clubStateOf } from "@/Domain/world/clubStates";
import { poolRolloverOrder } from "@/backend/estaduaisWorld";
import type { SaveService } from "@/backend/SaveService";
import type { CountryPyramid } from "@/types/pyramidTypes";
import type { Fixture, GroupsKnockoutMeta, LeagueSeasonMeta } from "@/types/calendarTypes";
import type { StandingRow } from "@/types/playerTypes";

const SQUADS = fileURLToPath(new URL("../example_data/squads/", import.meta.url));
const idsOf = (league: string) =>
  readdirSync(`${SQUADS}${league}`).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();

const row = (squadId: string): StandingRow =>
  ({ squadId, name: squadId, mp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0, form: [] } as unknown as StandingRow);

const PYRAMID = (pyramids as unknown as Record<string, CountryPyramid>).Brazil!;
const LEAGUES = ["brazil_serie_a", "brazil_serie_b", "brazil_serie_c", "brazil_serie_d", ESTADUAIS.POOL_SLUG];

let fxId = 0;
const fx = (round: number, home: string, away: string, h: number, a: number): Fixture => ({
  id: `f${++fxId}`, date: "2027-05-01", competition: ESTADUAIS.SERIE_D_SLUG, round, home, away, played: true,
  result: { home: h, away: a },
});

/** A played Série D: 16 groups of 6, the listed order is the group order; the top 4 played the knockout. */
function serieD(ids: string[]): { meta: GroupsKnockoutMeta; fixtures: Fixture[] } {
  const groups = Array.from({ length: 16 }, (_, g) => ({ name: String.fromCharCode(65 + g), clubs: ids.slice(g * 6, g * 6 + 6) }));
  const fixtures: Fixture[] = [];
  for (const g of groups) {
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) fixtures.push(fx(1, g.clubs[i]!, g.clubs[j]!, 1, 0));
  }
  const qualifiers = groups.flatMap((g) => g.clubs.slice(0, 4));
  const seeds: Record<string, number> = {};
  qualifiers.forEach((id, i) => { seeds[id] = i + 1; });
  for (let i = 0; i < 32; i++) fixtures.push(fx(11, qualifiers[i]!, qualifiers[63 - i]!, 2, 1));
  const meta: GroupsKnockoutMeta = {
    groups, groupRounds: [1],
    stages: [{ name: "r64", rounds: [11, 12], dates: ["2027-06-01", "2027-06-08"], drawn: true }],
    seeds, semifinalists: qualifiers.slice(0, 4), finalists: qualifiers.slice(0, 2), championId: qualifiers[0]!,
  };
  return { meta, fixtures };
}

describe("Série D ↔ pool exchange", () => {
  const ids = Object.fromEntries(LEAGUES.map((l) => [l, idsOf(l)])) as Record<string, string[]>;

  test("32 down from the D (the 5th and 6th of every group), 32 up from the pool, D stays 96", () => {
    expect(ids.brazil_serie_d).toHaveLength(96);
    const { meta, fixtures } = serieD(ids.brazil_serie_d!);
    const dOrder = groupsKnockoutFinalOrder(meta, fixtures, () => 0);
    const bottom = new Set(meta.groups.flatMap((g) => g.clubs.slice(4)));
    expect(new Set(dOrder.slice(-32))).toEqual(bottom);

    // Fake estaduais: each state's order is the reverse of the ids (so the order beats the level), pool clubs only.
    const pool = ids[ESTADUAIS.POOL_SLUG]!.map((id, i) => ({ id, state: clubStateOf(id), level: i }));
    const finalOrders = new Map<string, string[]>();
    for (const c of pool) (finalOrders.get(c.state) ?? finalOrders.set(c.state, []).get(c.state)!).unshift(c.id);
    const poolOrder = poolFinalOrder(pool, finalOrders);

    const standings: Record<string, StandingRow[]> = {};
    for (const l of LEAGUES) standings[l] = ids[l]!.map(row);
    standings.brazil_serie_d = reorderRows(standings.brazil_serie_d!, dOrder);
    standings[ESTADUAIS.POOL_SLUG] = reorderRows(standings[ESTADUAIS.POOL_SLUG]!, poolOrder);

    const unit: RolloverUnit = { country: "Brazil", pyramid: PYRAMID, leagues: LEAGUES, partial: false };
    const plan = planCountryRollover(unit, standings, undefined);
    const moves = (from: string, to: string) => plan.moves.filter((m) => m.from === from && m.to === to).map((m) => m.squadId);

    const down = moves("brazil_serie_d", ESTADUAIS.POOL_SLUG);
    expect(new Set(down)).toEqual(bottom);
    for (const g of meta.groups) expect(down.filter((id) => g.clubs.includes(id))).toHaveLength(2);

    const up = moves(ESTADUAIS.POOL_SLUG, "brazil_serie_d");
    expect(new Set(up)).toEqual(new Set(poolOrder.slice(0, 32)));
    const states = new Set(pool.map((c) => c.state));
    for (const s of states) {
      const best = finalOrders.get(s)![0]!;
      expect(up).toContain(best);   // one per state: its estadual's best pool club
    }
    const extras = up.length - states.size;
    expect(extras).toBe(32 - states.size);

    expect(moves("brazil_serie_c", "brazil_serie_d")).toHaveLength(4);
    expect(moves("brazil_serie_d", "brazil_serie_c")).toHaveLength(4);
    expect(plan.nextMembership.brazil_serie_d).toHaveLength(96);
    expect(plan.nextMembership[ESTADUAIS.POOL_SLUG]).toHaveLength(ids[ESTADUAIS.POOL_SLUG]!.length);
  });

  test("no estaduais: one per state by level, extras by state size", () => {
    const pool = [
      { id: "a1", state: "SP", level: 1 }, { id: "a2", state: "SP", level: 5 }, { id: "a3", state: "SP", level: 3 },
      { id: "b1", state: "RJ", level: 2 }, { id: "b2", state: "RJ", level: 4 },
      { id: "c1", state: "AC", level: 9 },
    ];
    expect(poolFinalOrder(pool, new Map(), 4)).toEqual(["c1", "b2", "a2", "a3", "b1", "a1"]);
  });

  test("a pool club that did not play its estadual ranks after those who did", () => {
    const pool = [{ id: "x", state: "SP", level: 9 }, { id: "y", state: "SP", level: 1 }];
    expect(poolFinalOrder(pool, new Map([["SP", ["y"]]]), 1)).toEqual(["y", "x"]);
  });
});

describe("poolRolloverOrder", () => {
  test("reads the estadual of the closing year only", async () => {
    const sp = ids2("SP");
    const metas: Record<string, LeagueSeasonMeta> = {
      [estadualSlugOf("SP")]: {
        year: 2027, totalRounds: 0,
        state: { state: "SP", format: "league", groups: [{ name: "A", clubs: [...sp] }], stages: [], semifinalists: [],
          finalists: [], championId: sp[sp.length - 1]! },
      } as unknown as LeagueSeasonMeta,
    };
    const service = {
      getLeagueMeta: async (_s: string, slug: string) => metas[slug] ?? null,
      getRound: async () => null,
    } as unknown as SaveService;
    const level = (id: string) => sp.indexOf(id);
    const order = await poolRolloverOrder(service, "s", 2027, sp, level);
    expect(order[0]).toBe(sp[sp.length - 1]);   // the champion, not the best by level
    const stale = await poolRolloverOrder(service, "s", 2028, sp, level);
    expect(stale[0]).toBe([...sp].sort((a, b) => level(b) - level(a))[0]);   // another year: by level
  });
});

function ids2(state: string): string[] {
  return idsOf(ESTADUAIS.POOL_SLUG).filter((id) => clubStateOf(id) === state);
}
