import type { CupMetaData, CupStage } from "@/types/calendarTypes";

/** Every date a stage is played on: leg 1 and leg 2 of a two-leg stage, else the single date. */
export function cupStageDates(stage: CupStage): string[] {
  return stage.dates && stage.dates.length > 0 ? stage.dates : [stage.date];
}

/** Round files of a stage: both legs of a two-leg stage, else the single round. */
export function cupStageRounds(stage: CupStage): number[] {
  return stage.rounds && stage.rounds.length > 0 ? stage.rounds : [stage.round];
}

/** A stage played over two legs. */
export function isTwoLegStage(stage: CupStage): boolean {
  return cupStageRounds(stage).length > 1;
}

/**
 * Pyramid tier of the clubs that join the cup at this stage (`cup.entries`), the highest one when
 * the entries mix tiers (Série C plus the invited clubs). Null when nobody joins there.
 */
export function cupStageEntryTier(cup: CupMetaData, stage: CupStage): number | null {
  const ids = cup.entries?.[stage.round] ?? [];
  let best: number | null = null;
  for (const id of ids) {
    const tier = cup.tiers[id];
    if (tier !== undefined && (best === null || tier < best)) best = tier;
  }
  return best;
}
