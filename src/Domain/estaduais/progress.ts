import { groupTable } from "@/Domain/continental/groupTable";
import { tieWinner, twoLegFixtures, withAggregate, type KnockoutTie } from "@/Domain/continental/knockout";
import { firstPhaseOrder } from "@/Domain/estaduais/finalOrder";
import type { Fixture, LeagueSeasonMeta, RoundFixtures, StateCupMeta } from "@/types/calendarTypes";

export type EstadualEvent =
  | { kind: "drawn"; stage: "sf" | "final" }
  | { kind: "undecidedTie"; stage: string; tieId: string }
  | { kind: "champion"; squadId: string; runnerUp: string };

export interface EstadualAdvance {
  meta:          LeagueSeasonMeta;
  writes:        RoundFixtures[];
  dateIndexAdds: Record<string, number[]>;
  events:        EstadualEvent[];
}

const allPlayed = (fx: readonly Fixture[] | undefined) => !!fx && fx.length > 0 && fx.every((f) => f.played && f.result);

const tieOrder = (leg1: readonly Fixture[]) => {
  const n = (f: Fixture) => Number(f.tieId?.split("_").at(-1) ?? 0);
  return [...leg1].sort((a, b) => n(a) - n(b));
};

/** Writes both legs of a knockout stage, marks it drawn and dates it in the index. */
function draw(meta: LeagueSeasonMeta, st: StateCupMeta, name: "sf" | "final", ties: KnockoutTie[], out: EstadualAdvance): void {
  const stage = st.stages.find((s) => s.name === name)!;
  const fx = twoLegFixtures(meta.leagueSlug, meta.year, name, ties, [...stage.rounds], [...stage.dates]);
  stage.drawn = true;
  for (const round of stage.rounds) {
    out.writes.push({ leagueSlug: meta.leagueSlug, round, fixtures: fx.filter((f) => f.round === round) });
  }
  stage.dates.forEach((d, i) => { (out.dateIndexAdds[d] ??= []).push(stage.rounds[i]!); });
  out.events.push({ kind: "drawn", stage: name });
}

/** Better-placed club hosts leg 2. */
const tieOf = (better: string, worse: string): KnockoutTie => ({ first: worse, second: better });

/**
 * Same contract as advanceGroupsKnockout: call once per played round, ascending; null when nothing changes.
 * First phase complete → semifinals (league 1×4, 2×3; groups A1×B2, B1×A2); leg 1 → aggregate on leg 2;
 * semifinal leg 2 → final (better first-phase club hosts leg 2); final leg 2 → champion.
 */
export function advanceEstadual(
  meta: LeagueSeasonMeta,
  roundsById: ReadonlyMap<number, Fixture[]>,
  playedRound: number,
): EstadualAdvance | null {
  if (!meta.state) return null;
  const st: StateCupMeta = structuredClone(meta.state);
  const out: EstadualAdvance = { meta: { ...meta, state: st }, writes: [], dateIndexAdds: {}, events: [] };
  const first = st.stages.find((s) => s.name === "first")!;
  const sf = st.stages.find((s) => s.name === "sf")!;

  if (first.rounds.includes(playedRound)) {
    if (sf.drawn) return null;
    const firstFx = first.rounds.flatMap((r) => roundsById.get(r) ?? []);
    const complete = first.rounds.every((r) => roundsById.has(r)) && allPlayed(firstFx);
    if (!complete) return null;
    const tables = st.groups.map((g) => groupTable(g.clubs, firstFx).map((r) => r.squadId));
    let ties: KnockoutTie[];
    if (st.format === "league") {
      const t = tables[0]!;
      ties = [tieOf(t[0]!, t[3]!), tieOf(t[1]!, t[2]!)];
    } else {
      const [a, b] = tables as [string[], string[]];
      ties = [tieOf(a[0]!, b[1]!), tieOf(b[0]!, a[1]!)];
    }
    const order = firstPhaseOrder(st, firstFx);
    const rank = (id: string) => order.indexOf(id);
    st.semifinalists = ties.flatMap((t) => [t.second, t.first]).sort((x, y) => rank(x) - rank(y));
    draw(out.meta, st, "sf", ties, out);
    return out;
  }

  const stage = st.stages.find((s) => s.name !== "first" && s.rounds.includes(playedRound));
  if (!stage || !stage.drawn) return null;
  const [r1, r2] = stage.rounds as [number, number];
  const leg1 = roundsById.get(r1);
  const leg2 = roundsById.get(r2);

  if (playedRound === r1) {
    if (!allPlayed(leg1)) return null;
    if (!leg2 || leg2.length !== leg1!.length) return out;
    const byTie = new Map(leg1!.map((f) => [f.tieId, f]));
    out.writes.push({ leagueSlug: meta.leagueSlug, round: r2, fixtures: leg2.map((f) => withAggregate(f, byTie.get(f.tieId)!)) });
    return out;
  }

  if (!allPlayed(leg1) || !allPlayed(leg2)) return null;
  const leg2ByTie = new Map(leg2!.map((f) => [f.tieId, f]));
  const winners: string[] = [];
  for (const l1 of tieOrder(leg1!)) {
    const w = tieWinner(l1, leg2ByTie.get(l1.tieId)!);
    if (!w) {
      out.events.push({ kind: "undecidedTie", stage: stage.name, tieId: l1.tieId ?? "" });
      return out;
    }
    winners.push(w);
  }

  if (stage.name === "sf") {
    // semifinalists are stored in first-phase order (best first).
    const rank = (id: string) => st.semifinalists.indexOf(id);
    const [x, y] = [...winners].sort((a, b) => rank(a) - rank(b)) as [string, string];
    st.finalists = [x, y];
    draw(out.meta, st, "final", [tieOf(x, y)], out);
    return out;
  }
  const champion = winners[0]!;
  st.championId = champion;
  const finalTie = leg1![0]!;
  const runnerUp = finalTie.home === champion ? finalTie.away : finalTie.home;
  out.events.push({ kind: "champion", squadId: champion, runnerUp });
  return out;
}
