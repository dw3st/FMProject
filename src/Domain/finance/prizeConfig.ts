import type { CupStageName, ContinentalSlug } from "@/types/calendarTypes";

/**
 * Prize money tables (`.claude/rules/AI-clubs/finance.md`,
 * `docs/superpowers/specs/2026-09-27-prizes-and-finances-design.md` §3). Pure config only —
 * nothing here reads or writes the save.
 */

/** League merit (paid at rollover, position 1..n): merit share + champion bonus, both of TV. */
export const LEAGUE_PRIZE = { MERIT_SHARE: 0.2, CHAMPION_SHARE: 0.05 } as const;

/** Cup: fraction of the country's tier-1 mean broadcasting paid for WINNING a stage. */
export const CUP_STAGE_SHARE: Record<CupStageName, number> = {
  preliminary: 0.003,
  phase1: 0.003,
  phase2: 0.003,
  phase3: 0.003,
  phase4: 0.005,
  r128: 0.003,
  r64: 0.003,
  r32: 0.005,
  r16: 0.008,
  qf: 0.011,
  sf: 0.015,
  final: 0.04, // winning the final (champion)
};
export const CUP_RUNNER_UP_SHARE = 0.02;

/**
 * Countries whose real cup pays far from the generic fraction of TV (2025 figures): every stage
 * and the runner-up multiplied. England (FA Cup, winner ~€4.5M), Spain (Copa del Rey, ~€1.2M),
 * Germany (DFB-Pokal, ~€11M). Other countries: × 1.
 */
export const CUP_COUNTRY_MULT: Record<string, number> = { England: 0.37, Spain: 0.15, Germany: 1.2 };

/**
 * Copa do Brasil: euros for WINNING each stage (the money for playing the next one), CBF 2025 values
 * at ~R$ 6.2 per euro; the final pays the champion R$ 77M, the loser R$ 33M. Reaching the final
 * pays nothing more (the semi-final winner is paid at the final).
 */
export const BRAZIL_CUP_PRIZE: { stages: Partial<Record<CupStageName, number>>; runnerUp: number } = {
  stages: {
    phase1: 0.17e6, phase2: 0.25e6, phase3: 0.37e6, phase4: 0.45e6,
    r32: 0.59e6, r16: 0.76e6, qf: 1.6e6, sf: 0, final: 12.4e6,
  },
  runnerUp: 5.3e6,
};
/** Supercopa do Brasil: the winner only, fraction of the Série A mean broadcasting. */
export const SUPERCUP_PRIZE_SHARE = 0.02;

/** Real 2025/26 (UEFA) and 2025 (CONMEBOL, US$ at ~0.9 per euro) values. */
export const CONTINENTAL_PRIZE: Record<
  ContinentalSlug,
  {
    participation: number;
    groupWin: number;
    groupDraw: number;
    r16: number;
    qf: number;
    sf: number;
    final: number;
    title: number;
  }
> = {
  ucl: { participation: 18.6e6, groupWin: 2.1e6, groupDraw: 0.7e6, r16: 11e6, qf: 12.5e6, sf: 15e6, final: 18.5e6, title: 6.5e6 },
  uel: { participation: 4.3e6, groupWin: 0.45e6, groupDraw: 0.15e6, r16: 1.75e6, qf: 2.5e6, sf: 4.5e6, final: 7e6, title: 6e6 },
  lib: { participation: 3e6, groupWin: 0.3e6, groupDraw: 0.1e6, r16: 1.2e6, qf: 1.7e6, sf: 2.3e6, final: 6.3e6, title: 15.3e6 },
  sud: { participation: 0.9e6, groupWin: 0.25e6, groupDraw: 0.1e6, r16: 0.55e6, qf: 0.65e6, sf: 0.75e6, final: 1.8e6, title: 4.1e6 },
};

/** Share of any prize (league/cup/continental) an AI club puts into its seasonal transfer budget. */
export const AI_PRIZE_SHARE = 0.5;
