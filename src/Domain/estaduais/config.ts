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
  /** Prize to the champion: share of the Série D median TV. */
  PRIZE_SHARE: 0.1,
} as const;
