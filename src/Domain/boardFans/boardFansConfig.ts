/**
 * Board and fans (`.claude/rules/game/board-fans.md`, Etapa 17). Every tunable number of the
 * human club's two confidence meters lives here; AI clubs simulate nothing.
 */
export const BOARD_FANS = {
  /** Both meters start here and drift back towards it. */
  START: 60,
  MIN: 0,
  MAX: 100,
  /**
   * Diminishing gains near the top: a positive change is × max(DAMP_MIN, 1 − (v − START) / span)
   * above START, so 90+ needs a genuinely great season. Losses are not damped.
   */
  DAMP_SPAN_FANS: 45,
  DAMP_SPAN_BOARD: 70,
  DAMP_MIN: 0.1,
  /**
   * Losses below START soften a little (× max(LOSS_DAMP_MIN, 1 − (START − v) / LOSS_DAMP_SPAN)), so
   * one disappointing season does not sink the fans to the floor.
   */
  LOSS_DAMP_SPAN: 80,
  LOSS_DAMP_MIN: 0.4,
  /** Daily snapshots kept in `BoardState.history` (the dashboard trend compares with 7 days ago). */
  HISTORY_DAYS: 14,
  TREND_DAYS: 7,
  /** Official results remembered for the fans' form term. */
  RECENT_RESULTS: 5,

  match: {
    /** Fans per result. */
    FANS_WIN: 2.5,
    FANS_DRAW: -0.3,
    FANS_LOSS: -2.5,
    /** A home defeat hurts more. */
    HOME_LOSS_MULT: 1.5,
    /** Derby / big match: the whole result delta. */
    DERBY_MULT: 1.5,
    /**
     * Fans: (points in the last 5 official games − expected points) × FORM_WEIGHT, expected points
     * per game = FORM_EXPECTED_BASE + FORM_EXPECTED_SPAN × expectation (a favourite must win more).
     */
    FORM_EXPECTED_BASE: 1.4,
    FORM_EXPECTED_SPAN: 1.1,
    FORM_WEIGHT: 0.25,
    /**
     * Expectation of a match in −1..1 (+1 = clear favourite): (own level − opponent level + home
     * bonus) / EXPECTATION_SCALE, from `clubLevel`. A win is worth × (1 − WIN_EXPECT × e), a defeat
     * × (1 + LOSS_EXPECT × e); a draw moves by −DRAW_EXPECT_* × e (a favourite's draw costs).
     */
    EXPECTATION_SCALE: 0.8,
    EXPECTATION_HOME_BONUS: 0.1,
    WIN_EXPECT: 0.6,
    LOSS_EXPECT: 0.6,
    /**
     * A favourite (e > 0) uses softer numbers (4.39, tester-report save analysis: a 94-point runner-up kept its
     * fans at 37–40, and a big club winning everything topped out near 68): expected points per game
     * FORM_EXPECTED_BASE + FAVOURITE_FORM_SPAN × e (2.0 at most), a win × (1 − FAVOURITE_WIN_EXPECT × e), a defeat
     * × (1 + FAVOURITE_LOSS_EXPECT × e). The underdog side keeps the numbers above.
     */
    FAVOURITE_FORM_SPAN: 0.6,
    FAVOURITE_WIN_EXPECT: 0.4,
    FAVOURITE_LOSS_EXPECT: 0.35,
    DRAW_EXPECT_FANS: 1,
    DRAW_EXPECT_BOARD: 0.4,
    /** Board per result. */
    BOARD_WIN: 0.8,
    BOARD_DRAW: 0,
    BOARD_LOSS: -0.8,
    /** Board per league match: POSITION_WEIGHT × (target − position) / leagueSize × season weight. */
    POSITION_WEIGHT: 2.5,
    /** Season weight = SEASON_WEIGHT_MIN + (1 − SEASON_WEIGHT_MIN) × played / total. */
    SEASON_WEIGHT_MIN: 0.4,
    /**
     * A win never lowers the board on its own (tester report): far below the target, the position term
     * outweighed a favourite's small win bonus. The board change of a win is at least this.
     */
    BOARD_WIN_FLOOR: 0.1,
  },

  events: {
    TITLE_BOARD: 12,
    TITLE_FANS: 12,
    /** A cup/continental stage won (the "bonus" competitions). */
    STAGE_BOARD: 1,
    STAGE_FANS: 1.5,
    /** Knocked out early: cup before the quarter-finals, continental in the group stage (or 25th–36th of the league phase). */
    EARLY_EXIT_BOARD: -2.5,
    EARLY_EXIT_FANS: -2,
    PROMOTED_BOARD: 10,
    PROMOTED_FANS: 10,
    RELEGATED_BOARD: -15,
    RELEGATED_FANS: -12,
  },

  transfer: {
    /** A sale worth at least this share of the annual revenue is a "big profit" for the board. */
    BIG_SALE_REVENUE_SHARE: 0.1,
    BIG_SALE_BOARD: 3,
    /** A purchase that leaves the balance negative. */
    OVER_BUDGET_BOARD: -4,
    /** Asking the bank for money. */
    BANK_LOAN_BOARD: -3,
    /** A signing that takes the wage bill past the ceiling (12.54.1): allowed, the board loses confidence. */
    OVER_PAYROLL_BOARD: -2,
    /** Selling the squad's best player, or one with at least IDOL_SEASONS seasons at the club. */
    IDOL_SALE_FANS: -8,
    IDOL_SEASONS: 4,
  },

  weekly: {
    /** Negative balance: NEG_BASE plus up to NEG_EXTRA_MAX more the deeper it is (in weeks of revenue). */
    NEG_BASE: -1,
    NEG_EXTRA_MAX: -1.5,
    NEG_DEPTH_WEEKS: 8,
    POSITIVE: 0.2,
    /** Share of the gap to START closed every week (no events: the mood normalises). */
    BOARD_DRIFT: 0.02,
    FANS_DRIFT: 0.03,
  },

  season: {
    /** Objective met: MET_BASE + MET_SCALE × (target − position) / size, at most MET_MAX. */
    MET_BASE: 8,
    MET_SCALE: 12,
    MET_MAX: 15,
    /** Objective missed: −(MISS_BASE + MISS_SCALE × (position − target) / size), at most MISS_MAX. */
    MISS_BASE: 6,
    MISS_SCALE: 30,
    MISS_MAX: 20,
    /** After the evaluation both meters keep this share of their distance to START. */
    CARRY: 0.5,
    /** Board ≥ this at the end of the season → budget bonus. */
    BONUS_THRESHOLD: 75,
    /** Bonus = revenue × (BONUS_BASE + BONUS_SPAN × (board − threshold) / (100 − threshold)). */
    BONUS_BASE: 0.02,
    BONUS_SPAN: 0.04,
  },

  status: {
    /** Below: a warning (once per downward crossing; re-armed at WARNING_RESET). */
    WARNING: 35,
    WARNING_RESET: 40,
    /** Below: an ultimatum (sacking enabled only). */
    ULTIMATUM: 25,
    ULTIMATUM_MATCHES: 5,
    ULTIMATUM_POINTS: 7,
    /** Fewer league matches left in the season than this: no ultimatum (the season review decides). */
    ULTIMATUM_MIN_MATCHES: 3,
    /** Ultimatum met: the board relaxes a little. */
    ULTIMATUM_MET_BOARD: 5,
    /** Below: sacked (sacking enabled only). */
    SACK: 15,
    /** Above: praise (once per upward crossing; re-armed at PRAISE_RESET). */
    PRAISE: 80,
    PRAISE_RESET: 70,
  },

  /**
   * A big club's board (tester report: Barcelona or Real Madrid out of the title race felt nothing): a title objective
   * at a HIGH or ELITE club, or a continental one at an ELITE club. Only falling short changes: the table position
   * below the target weighs more, a missed season costs more and stays longer, an ultimatum asks for more points.
   * Measured by scripts/board-pressure-sim.ts (.claude/rules/game/board-fans.md).
   */
  demanding: {
    POSITION_MULT: 1.6,
    MISS_BASE: 8,
    MISS_SCALE: 50,
    MISS_MAX: 30,
    /** Share of the distance to START kept into the next season, when below START. */
    CARRY_BELOW: 0.85,
    ULTIMATUM_POINTS: 9,
  },

  objective: {
    /** Expected position ≤ this → title. */
    TITLE_RANK: 2,
    /** Strength bonus by financial tier when ranking the league (club level units). */
    TIER_LEVEL_BONUS: { LOW: -0.1, MEDIUM: 0, HIGH: 0.1, ELITE: 0.2 },
    /** Expected position within this many places of the relegation zone → avoid relegation. */
    RELEGATION_MARGIN: 2,
    /** Mid-table target as a share of the league size (capped above the relegation zone). */
    MID_TABLE_SHARE: 0.7,
  },

  gate: {
    /** Stadium fill by fans: 0 → MIN, START → DEFAULT (the AI/neutral fill rate), 100 → MAX. */
    FILL_MIN: 0.45,
    FILL_MAX: 0.9,
  },

  followers: {
    /** Followers gain multiplier at the rollover: 0 → MIN, START → 1, 100 → MAX. */
    MULT_MIN: 0.8,
    MULT_MAX: 1.2,
  },
} as const;
