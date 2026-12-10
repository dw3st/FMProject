import { tieWinner, twoLegFixtures, withAggregate, type KnockoutTie } from "@/Domain/continental/knockout";
import { bracketTies } from "@/Domain/continental/leaguePhase";
import { bracketSlotOrder, rankQualifiers } from "@/Domain/groupsKnockout/seeding";
import { GROUPS_KNOCKOUT } from "@/Domain/groupsKnockout/config";
import type { Fixture, GroupsKnockoutMeta, LeagueSeasonMeta, RoundFixtures } from "@/types/calendarTypes";

export type GroupsKnockoutEvent =
  | { kind: "drawn"; stage: string }
  | { kind: "undecidedTie"; stage: string; tieId: string }
  | { kind: "champion"; squadId: string };

export interface GroupsKnockoutAdvance {
  meta:   LeagueSeasonMeta;
  writes: RoundFixtures[];
  events: GroupsKnockoutEvent[];
}

const allPlayed = (fx: readonly Fixture[] | undefined) => !!fx && fx.length > 0 && fx.every((f) => f.played && f.result);

/** Ties of a stage in tie order (the `_n` suffix of `tieId`). */
function tieOrder(leg1: readonly Fixture[]): Fixture[] {
  const n = (f: Fixture) => Number(f.tieId?.split("_").at(-1) ?? 0);
  return [...leg1].sort((a, b) => n(a) - n(b));
}

/** Writes the two legs of stage `stageIndex` and marks it drawn (on `gk`, already a copy). */
function draw(meta: LeagueSeasonMeta, gk: GroupsKnockoutMeta, stageIndex: number, ties: KnockoutTie[]): RoundFixtures[] {
  const stage = gk.stages[stageIndex]!;
  const fx = twoLegFixtures(meta.leagueSlug, meta.year, stage.name, ties, [...stage.rounds], [...stage.dates]);
  stage.drawn = true;
  return stage.rounds.map((round) => ({ leagueSlug: meta.leagueSlug, round, fixtures: fx.filter((f) => f.round === round) }));
}

/**
 * Advances the knockout after `playedRound` was played (call once per played round, ascending). Groups complete →
 * seeds and round of 64; leg 1 complete → aggregate on leg 2; leg 2 complete → winners and the next stage
 * (semifinalists, finalists, champion recorded). Null when nothing changes.
 */
export function advanceGroupsKnockout(
  meta: LeagueSeasonMeta,
  roundsById: ReadonlyMap<number, Fixture[]>,
  playedRound: number,
): GroupsKnockoutAdvance | null {
  const src = meta.groupsKnockout;
  if (!src) return null;
  const gk: GroupsKnockoutMeta = structuredClone(src);
  const next: LeagueSeasonMeta = { ...meta, groupsKnockout: gk };
  const writes: RoundFixtures[] = [];
  const events: GroupsKnockoutEvent[] = [];

  // Groups → round of 64
  if (gk.groupRounds.includes(playedRound)) {
    if (gk.stages[0]!.drawn || !gk.groupRounds.every((r) => allPlayed(roundsById.get(r)))) return null;
    const groupFx = gk.groupRounds.flatMap((r) => roundsById.get(r) ?? []);
    const ranked = rankQualifiers(gk.groups, groupFx, GROUPS_KNOCKOUT.QUALIFY);
    gk.seeds = Object.fromEntries(ranked.map((id, i) => [id, i + 1]));
    const slotted = bracketSlotOrder(ranked.length).map((s) => ranked[s - 1]!);
    writes.push(...draw(next, gk, 0, bracketTies(gk.seeds, slotted)));
    events.push({ kind: "drawn", stage: gk.stages[0]!.name });
    return { meta: next, writes, events };
  }

  const si = gk.stages.findIndex((s) => s.rounds.includes(playedRound));
  if (si < 0) return null;
  const stage = gk.stages[si]!;
  const [r1, r2] = stage.rounds;

  // Leg 1 → aggregate on leg 2
  if (playedRound === r1) {
    const leg1 = roundsById.get(r1);
    if (!allPlayed(leg1)) return null;
    const leg2 = roundsById.get(r2);
    // Leg 2 not loaded (or not the same ties): never write an empty round over it.
    if (!leg2 || leg2.length !== leg1!.length) return { meta: next, writes, events };
    const byTie = new Map(leg1!.map((f) => [f.tieId, f]));
    writes.push({
      leagueSlug: meta.leagueSlug, round: r2,
      fixtures: leg2.map((f) => withAggregate(f, byTie.get(f.tieId)!)),
    });
    return { meta: next, writes, events };
  }

  // Leg 2 → winners → next stage
  const leg1 = roundsById.get(r1);
  const leg2 = roundsById.get(r2);
  if (!allPlayed(leg1) || !allPlayed(leg2)) return null;
  const leg2ByTie = new Map(leg2!.map((f) => [f.tieId, f]));
  const winners: string[] = [];
  for (const l1 of tieOrder(leg1!)) {
    const w = tieWinner(l1, leg2ByTie.get(l1.tieId)!);
    if (!w) {
      events.push({ kind: "undecidedTie", stage: stage.name, tieId: l1.tieId ?? "" });
      return { meta: next, writes, events };
    }
    winners.push(w);
  }

  if (stage.name === "qf") gk.semifinalists = winners;
  if (stage.name === "sf") gk.finalists = winners;
  if (stage.name === "final") {
    gk.championId = winners[0]!;
    events.push({ kind: "champion", squadId: winners[0]! });
    return { meta: next, writes, events };
  }
  writes.push(...draw(next, gk, si + 1, bracketTies(gk.seeds, winners)));
  events.push({ kind: "drawn", stage: gk.stages[si + 1]!.name });
  return { meta: next, writes, events };
}
