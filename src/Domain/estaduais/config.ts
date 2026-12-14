/** Constants of the Brazilian state championships (estaduais). */
export const ESTADUAIS = {
  COUNTRY: "Brazil",
  POOL_SLUG: "brazil_estaduais",
  SERIE_D_SLUG: "brazil_serie_d",
  /** First and last day of the dates window (MM-DD). */
  START_MMDD: "01-10",
  END_MMDD: "03-07",
  /** Weekend dates in the window. */
  DATES: 11,
  MAX_CLUBS: 16,
  MIN_CLUBS: 8,
  /** Up to this many clubs: one single round robin; more: two groups. */
  LEAGUE_MAX: 12,
  /** Dates available to the first phase (11 minus 2 semifinal + 2 final legs). */
  FIRST_PHASE_DATES: 7,
  SEMIFINALISTS: 4,
  /** Pool clubs promoted to the Série D and Série D clubs relegated (2 per group × 16). */
  EXCHANGE: 32,
  RELEGATED_PER_GROUP: 2,
  TITLE_POINTS: 20,
  BOARD_TITLE: 4,
  FANS_TITLE: 6,
  /**
   * Prize to the champion in EUR by state (2025 federation figures where known, R$ at 6.2 per euro; the others are
   * estimates by the strength of the state). A state missing here gets PRIZE_DEFAULT.
   */
  PRIZE: { SP: 806_000, RJ: 323_000, MG: 242_000, RS: 161_000, PR: 129_000, BA: 81_000, PE: 81_000, CE: 81_000, GO: 81_000, SC: 81_000 } as Record<string, number>,
  PRIZE_DEFAULT: 32_000,
} as const;
