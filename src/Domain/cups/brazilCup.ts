import type { CupMetaData, CupStage, CupStageName, Fixture, LeagueCalendarResult, LeagueSeasonMeta, RoundFixtures } from "@/types/calendarTypes";
import { cupSlugOf } from "@/Domain/cups/cupIds";
import { drawTies, type CupEntrant, type CupTie } from "@/Domain/cups/cupDraw";
import { fixtureWinner, stageComplete } from "@/Domain/cups/cupProgress";
import { stageFixtures } from "@/Domain/cups/generateCup";
import { tieWinner, twoLegFixtures } from "@/Domain/continental/knockout";
import { addDays, daysBetween } from "@/Domain/dates";
import { mulberry32, seedFrom } from "@/Domain/rng";

/**
 * Copa do Brasil in the CBF format: 128 clubs, four single-leg rounds (the lower club hosts), then
 * two-leg ties from the fifth phase (`r32`) to the semi-finals and a single neutral final. Série C
 * and four invited clubs join at phase 2, Série B at phase 3, Série A at the fifth phase.
 */

export interface BrazilCupClubs {
  serieA: string[];
  serieB: string[];
  serieC: string[];
  /** Clubs outside the Séries A–C, best first. */
  others: string[];
}

export const BRAZIL_CUP = {
  COUNTRY: "Brazil",
  INVITED: 4,
  PHASE1: 64,
  /** Phase 1, phase-5 leg 1 and the final: the CBF's fixed dates (month-day). */
  START: "01-06",
  PHASE5: "02-24",
  FINAL: "12-05",
  /** Days between the two legs of a tie (minimum), and between two stages. */
  LEG_GAP: 7,
  STAGE_GAP: 3,
  /** Target days from leg 1 to leg 2. */
  LEG_TARGET: 14,
} as const;

/** Stages: name, first round, two legs? */
const PLAN: { name: CupStageName; round: number; legs: 1 | 2 }[] = [
  { name: "phase1", round: 1, legs: 1 },
  { name: "phase2", round: 2, legs: 1 },
  { name: "phase3", round: 3, legs: 1 },
  { name: "phase4", round: 4, legs: 1 },
  { name: "r32", round: 5, legs: 2 },
  { name: "r16", round: 7, legs: 2 },
  { name: "qf", round: 9, legs: 2 },
  { name: "sf", round: 11, legs: 2 },
  { name: "final", round: 13, legs: 1 },
];

const TOTAL_ROUNDS = 13;

/** The four invited clubs (others ranks 1–4) and the 64 of phase 1 (ranks 5–68). */
export function brazilCupEntrants(c: BrazilCupClubs): { phase1: string[]; invited: string[] } {
  return {
    invited: c.others.slice(0, BRAZIL_CUP.INVITED),
    phase1: c.others.slice(BRAZIL_CUP.INVITED, BRAZIL_CUP.INVITED + BRAZIL_CUP.PHASE1),
  };
}

const isWednesday = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() === 3;

/** `d`, or the nearest day that is not blocked (later first on a tie). */
function unblocked(d: string, blocked: ReadonlySet<string>): string {
  if (!blocked.has(d)) return d;
  for (let k = 1; k < 366; k++) {
    if (!blocked.has(addDays(d, k))) return addDays(d, k);
    if (!blocked.has(addDays(d, -k))) return addDays(d, -k);
  }
  return d;
}

/**
 * Greedy pick of one date per target, in order: at least `gaps[i]` days after the previous date and
 * room left for the following ones before `hi` (`gaps` has one more entry than `targets`: the last is
 * the gap to `hi`). Never a blocked day; a busy day costs most, then the day after a busy day, then a
 * day that is not a Wednesday, then the distance to the target.
 */
function pickDates(
  start: string, hi: string, targets: string[], gaps: number[], busy: ReadonlySet<string>, blocked: ReadonlySet<string>,
): string[] {
  const out: string[] = [];
  let prev = start;
  for (let i = 0; i < targets.length; i++) {
    const earliest = addDays(prev, gaps[i]!);
    const latest = addDays(hi, -gaps.slice(i + 1).reduce((a, b) => a + b, 0));
    let best: string | null = null;
    let bestCost = Infinity;
    for (let d = earliest; d <= latest; d = addDays(d, 1)) {
      if (blocked.has(d)) continue;
      const cost = (busy.has(d) ? 10_000 : 0) + (busy.has(addDays(d, -1)) ? 100 : 0)
        + (isWednesday(d) ? 0 : 30) + Math.abs(daysBetween(targets[i]!, d));
      if (cost < bestCost) { bestCost = cost; best = d; }
    }
    const pick = best ?? earliest;
    out.push(pick);
    prev = pick;
  }
  return out;
}

/**
 * The 13 dates of the Brazil cup (round i+1 ↔ date i): phase 1 on 01-06, the fifth phase's leg 1
 * on 02-24 and the final on 12-05 (the CBF's, kept even when busy, moved only off a blocked day),
 * phases 2–4 spread between them, the r32 leg 2 to the semi-final leg 2 spread to the final with
 * the two legs of a tie 7+ days apart.
 */
export function brazilCupDates(year: number, busy: Set<string>, blocked: Set<string>): string[] {
  const start = unblocked(`${year}-${BRAZIL_CUP.START}`, blocked);
  const phase5 = unblocked(`${year}-${BRAZIL_CUP.PHASE5}`, blocked);
  const final = unblocked(`${year}-${BRAZIL_CUP.FINAL}`, blocked);
  const g = BRAZIL_CUP.STAGE_GAP, l = BRAZIL_CUP.LEG_GAP;

  const span1 = daysBetween(start, phase5);
  const early = pickDates(start, phase5, [1, 2, 3].map((k) => addDays(start, Math.round((span1 * k) / 4))), [g, g, g, g], busy, blocked);

  const span2 = daysBetween(phase5, final);
  const r16 = addDays(phase5, Math.round(span2 / 4));
  const qf = addDays(phase5, Math.round(span2 / 2));
  const sf = addDays(phase5, Math.round((span2 * 3) / 4));
  const t = BRAZIL_CUP.LEG_TARGET;
  const late = pickDates(
    phase5, final,
    [addDays(phase5, t), r16, addDays(r16, t), qf, addDays(qf, t), sf, addDays(sf, t)],
    [l, g, l, g, l, g, l, g], busy, blocked,
  );
  return [start, ...early, phase5, ...late, final];
}

export interface GenerateBrazilCupArgs {
  year: number;
  clubs: BrazilCupClubs;
  /** Club tier (1 = Série A …); missing clubs get A 1, B 2, C 3, others 4. */
  tiers: Record<string, number>;
  busyDates: Set<string>;
  blockedDates: Set<string>;
  seedKey: string;
}

/** Copa do Brasil for one season: every stage dated, phase 1 drawn. Null when the club counts don't fit the format. */
export function generateBrazilCup(a: GenerateBrazilCupArgs): LeagueCalendarResult | null {
  const { phase1, invited } = brazilCupEntrants(a.clubs);
  const { serieA, serieB, serieC } = a.clubs;
  const n2 = phase1.length / 2 + serieC.length + invited.length;
  const n3 = n2 / 2 + serieB.length;
  const n5 = n3 / 4 + serieA.length;
  if (phase1.length === 0 || phase1.length % 2 || n2 % 2 || n3 % 4 || n5 !== 32) return null;

  const slug = cupSlugOf(BRAZIL_CUP.COUNTRY);
  const tierOf = (id: string, fallback: number) => a.tiers[id] ?? fallback;
  const tiers: Record<string, number> = {};
  for (const id of serieA) tiers[id] = tierOf(id, 1);
  for (const id of serieB) tiers[id] = tierOf(id, 2);
  for (const id of serieC) tiers[id] = tierOf(id, 3);
  for (const id of [...invited, ...phase1]) tiers[id] = tierOf(id, 4);

  const dates = brazilCupDates(a.year, a.busyDates, a.blockedDates);
  const dateOf = (round: number) => dates[round - 1]!;
  const stages: CupStage[] = PLAN.map((p) => ({
    round: p.round, name: p.name, date: dateOf(p.round), entrants: [], drawn: false,
    ...(p.legs === 2 ? { rounds: [p.round, p.round + 1], dates: [dateOf(p.round), dateOf(p.round + 1)] } : {}),
  }));

  const firstEntrants: CupEntrant[] = phase1.map((id) => ({ id, tier: tiers[id]! }));
  const ties = drawTies(firstEntrants, mulberry32(seedFrom(`${a.seedKey}:1`)), false);
  stages[0] = { ...stages[0]!, entrants: [...phase1], drawn: true };

  const rounds: RoundFixtures[] = Array.from({ length: TOTAL_ROUNDS }, (_, i) => ({
    leagueSlug: slug,
    round: i + 1,
    fixtures: i === 0 ? stageFixtures(slug, a.year, stages[0]!, ties) : [],
  }));
  const dateIndex = Object.fromEntries(dates.map((d, i) => [d, [i + 1]]));
  const cup: CupMetaData = {
    country: BRAZIL_CUP.COUNTRY, stages, byes: [], tiers, championId: null,
    format: "brazil",
    entries: { 2: [...serieC, ...invited], 3: [...serieB], 5: [...serieA] },
  };

  return {
    meta: {
      leagueSlug: slug, year: a.year,
      start: dates[0]!, end: dates[TOTAL_ROUNDS - 1]!,
      totalRounds: TOTAL_ROUNDS, kind: "cup", cup,
    },
    rounds,
    dateIndex,
  };
}

const lastRoundOf = (s: CupStage) => (s.rounds ? s.rounds[s.rounds.length - 1]! : s.round);

/** Winners of the stage ending at `round`, or null while any tie is undecided. */
function stageWinners(stage: CupStage, fixtures: Fixture[], previousRound?: Fixture[]): string[] | null {
  if (!stage.rounds) return stageComplete(fixtures) ? fixtures.map((f) => fixtureWinner(f)!) : null;
  if (fixtures.length === 0 || !previousRound) return null;
  const winners: string[] = [];
  for (const leg2 of fixtures) {
    const leg1 = previousRound.find((f) => f.tieId === leg2.tieId);
    if (!leg1) return null;
    const w = tieWinner(leg1, leg2);
    if (!w) return null;
    winners.push(w);
  }
  return winners;
}

/**
 * Draw the stage after the one ending at `round` once it is decided (single leg: every winner;
 * two legs: every tie on aggregate, leg 1 from `previousRound`). Winners plus the clubs entering at
 * the next stage (`cup.entries`) are drawn; the lower club hosts (leg 1 in a two-leg tie). Null
 * after a leg 1, an undecided stage, the final or a stage already drawn.
 */
export function drawNextBrazilStage(
  meta: LeagueSeasonMeta,
  round: number,
  fixtures: Fixture[],
  seedKey: string,
  previousRound?: Fixture[],
): { meta: LeagueSeasonMeta; rounds: RoundFixtures[] } | null {
  const cup = meta.cup;
  if (!cup) return null;
  const idx = cup.stages.findIndex((s) => lastRoundOf(s) === round);
  if (idx < 0) return null; // leg 1, or not a round of the cup
  const next = cup.stages[idx + 1];
  if (!next || next.drawn) return null;
  const winners = stageWinners(cup.stages[idx]!, fixtures, previousRound);
  if (!winners) return null;

  const entrantIds = [...winners, ...(cup.entries?.[next.round] ?? [])];
  const entrants: CupEntrant[] = entrantIds.map((id) => {
    const tier = cup.tiers[id];
    if (tier === undefined) throw new Error(`drawNextBrazilStage: unknown club id "${id}" — not in cup.tiers`);
    return { id, tier };
  });
  const isFinal = next.name === "final";
  const ties: CupTie[] = drawTies(entrants, mulberry32(seedFrom(`${seedKey}:${next.round}`)), isFinal);

  const drawnStage: CupStage = { ...next, entrants: entrantIds, drawn: true };
  const stages = cup.stages.map((s) => (s.round === next.round ? drawnStage : s));
  const slug = meta.leagueSlug;
  let rounds: RoundFixtures[];
  if (drawnStage.rounds && drawnStage.dates) {
    const all = twoLegFixtures(
      slug, meta.year, drawnStage.name, ties.map((t) => ({ first: t.home, second: t.away })), drawnStage.rounds, drawnStage.dates,
    );
    rounds = drawnStage.rounds.map((r) => ({ leagueSlug: slug, round: r, fixtures: all.filter((f) => f.round === r) }));
  } else {
    rounds = [{ leagueSlug: slug, round: drawnStage.round, fixtures: stageFixtures(slug, meta.year, drawnStage, ties) }];
  }
  return { meta: { ...meta, cup: { ...cup, stages } }, rounds };
}

/** Champion once the final (round 13) is played and decided; else null. */
export function brazilCupChampion(meta: LeagueSeasonMeta, finalFixtures: Fixture[]): string | null {
  const last = meta.cup?.stages[meta.cup.stages.length - 1];
  if (!last || finalFixtures.length !== 1 || finalFixtures[0]!.round !== last.round) return null;
  return fixtureWinner(finalFixtures[0]!);
}

/**
 * Who went through a cup tie with this fixture, or null while undecided: a single-leg stage by the
 * fixture itself; a two-leg stage only on its second leg, by aggregate (`leg1` = the first leg of
 * the same tie). A first leg is never a decision.
 */
export function cupTieOutcome(
  stage: CupStage,
  fixture: Fixture,
  leg1?: Fixture,
): { winner: string; loser: string } | null {
  let winner: string | null;
  if (stage.rounds && stage.rounds.length > 1) {
    if (fixture.round !== stage.rounds[stage.rounds.length - 1] || !leg1) return null;
    winner = tieWinner(leg1, fixture);
  } else {
    winner = fixtureWinner(fixture);
  }
  if (winner === null) return null;
  return { winner, loser: winner === fixture.home ? fixture.away : fixture.home };
}

/** A cup in the Copa do Brasil format. */
export const isBrazilFormat = (meta: LeagueSeasonMeta | null | undefined): boolean => meta?.cup?.format === "brazil";

/**
 * Whether a cup may be archived and regenerated today. The Copa do Brasil ends on 12-05, after the
 * Brazil rollover: it waits for its champion (or for its last date to pass). Other cups: always.
 */
export function cupReadyToRoll(meta: LeagueSeasonMeta, today: string): boolean {
  if (!isBrazilFormat(meta)) return true;
  return meta.cup!.championId !== null || today > meta.end;
}
