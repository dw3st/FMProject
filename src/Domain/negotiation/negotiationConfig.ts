/**
 * Negotiation, sell-on clauses and loans (`.claude/rules/game/negotiation.md`). Every tunable
 * number of Etapa 21 lives here.
 */
export const NEGOTIATION = {
  /** Seller accepts at this decision score (the counter-offer targets it). */
  ACCEPT_SCORE: 0.8,
  /** Below this score the seller refuses instead of countering. */
  COUNTER_MIN_SCORE: 0.45,
  /** Relative strength (rating − team average) of a "star": always countered, never cheap. */
  STAR_GAP: 0.5,
  /** A star is never sold below this share of his value. */
  STAR_MIN_OFFER: 0.8,
  /** Offers per player per day. */
  ROUNDS_PER_DAY: 3,
  /** An offer below this share of the value ends the talks. */
  LOWBALL_RATIO: 0.6,
  LOWBALL_BAN_DAYS: 14,

  /** Sell-on percentages the UI offers. */
  SELL_ON_PCTS: [0, 10, 20, 30] as const,
  /** Value of every 10% of sell-on, as a share of the fee (young: ≤ YOUNG_AGE). */
  SELL_ON_VALUE_PER_10: 0.04,
  SELL_ON_VALUE_PER_10_YOUNG: 0.06,
  YOUNG_AGE: 23,

  /** AI bids for the human's players. */
  BID: {
    VALID_DAYS: 5,
    /** Opening fee = value × (FEE_MIN + rng × FEE_SPREAD), never above the club's max. */
    FEE_MIN: 0.85,
    FEE_SPREAD: 0.2,
    /** The most a club pays: value × MAX_RATIO (and its transfer budget / price cap). */
    MAX_RATIO: 1.25,
    /** A bid needs a max of at least this share of the value. */
    MIN_MAX_RATIO: 0.6,
    /** Chance the bid includes a sell-on clause for the human club (10 or 20%). */
    SELL_ON_CHANCE: 0.25,
    /** Daily chance of a bid for an unlisted standout of the human squad. */
    UNLISTED_CHANCE: 0.03,
    /** Pending bids at a time. */
    MAX_PENDING: 6,
    /** Live transfer bids for the same player (from different clubs, D6). */
    MAX_PER_PLAYER: 2,
  },

  /**
   * Asking price of a player the human lists for sale (#88). `r = asking / value`: below the value
   * clubs come sooner, from a wider band and bid near the asking price; above it fewer come and they
   * open between the value and the asking price. r = 1 (or no price) = the plain listing.
   */
  ASKING: {
    /** r < 1: daily bid rate × (1 + DISCOUNT_FREQ_SLOPE × (1 − r)), at most MAX_FREQ_MULT. */
    DISCOUNT_FREQ_SLOPE: 2,
    MAX_FREQ_MULT: 2,
    /** r > 1: daily bid rate × r^−PREMIUM_FREQ_POWER. */
    PREMIUM_FREQ_POWER: 2,
    /** r < 1: the need's rating band widens by BAND_PER_DISCOUNT × (1 − r), at most BAND_MAX_EXTRA. */
    BAND_PER_DISCOUNT: 2.5,
    BAND_MAX_EXTRA: 0.5,
    /** r < 1: a club bids only if it can pay at least DISCOUNT_AFFORD × the asking price. */
    DISCOUNT_AFFORD: 0.9,
    /** Lowest asking price: MIN_RATIO × the value (and never below €0,1M). */
    MIN_RATIO: 0.3,
    /** r < 1: clubs tried in turn until one can bid (budget, wage room); 1 = the plain listing. */
    DISCOUNT_TRIES: 2,
    /** r < 1: opening fee = asking × (DISCOUNT_FEE_MIN + rng × DISCOUNT_FEE_SPREAD). */
    DISCOUNT_FEE_MIN: 0.95,
    DISCOUNT_FEE_SPREAD: 0.05,
    /** r > 1: opening fee = value + (asking − value) × (PREMIUM_FEE_MIN + rng × PREMIUM_FEE_SPREAD). */
    PREMIUM_FEE_MIN: 0.2,
    PREMIUM_FEE_SPREAD: 0.5,
    /** Highest asking price accepted by the route, EUR. */
    MAX_PRICE: 2_000_000_000,
  },

  /**
   * A player who arrives without a fee (pre-contract, free agent; tester report, 4.47.9): he keeps part of the saved fee
   * as a signing bonus (luvas), asks a little more wage, and other clubs compete for him.
   */
  FREE_SIGNING: {
    /** Pre-contract signing bonus: market value × share, × (1 + PER_RIVAL × clubs competing). A free agent asks none (12.28.5). */
    BONUS_SHARE_PRE: 0.25,
    PER_RIVAL: 0.15,
    /** Wage demand × this on a pre-contract (not a free agent, 12.28.5). */
    WAGE_PREMIUM: 1.1,
    /** Weight of the bonus (offered / asked, capped at 1,5) in his choice between clubs, beside `PREFERENCE`. */
    BONUS_WEIGHT: 0.2,
    /** Each fitting AI club enters with this chance × need urgency; at most MAX_RIVALS. */
    RIVAL_CHANCE: 0.6,
    /** Share of the free agents with clubs after them in a given week; the rest sign for their demand (tester report, 12.50). Pre-contracts always draw rivals. */
    FREE_DISPUTED_SHARE: 0.5,
    MAX_RIVALS: 2,
    /** A rival offers wage = its own demand × (1 + rng × WAGE_SPREAD) and bonus = ask × (BONUS_MIN + rng × BONUS_SPREAD). */
    WAGE_SPREAD: 0.12,
    BONUS_MIN: 0.95,
    BONUS_SPREAD: 0.25,
    /** A rival needs transfer budget for this share of the bonus. */
    BUDGET_RATIO: 0.9,
  },

  /** Rivals for the same target (Etapa 25, `.claude/rules/game/negotiation.md`). */
  RIVAL: {
    /** One candidate a day (drawn by urgency) enters with BASE × need urgency × (0,5 + 0,5 × relative rating of the target). */
    BASE: 0.25,
    MAX_PER_TARGET: 2,
    DEADLINE_DAYS: 3,
    /** The human must offer at least the best rival fee the seller accepts × FLOOR_MULT. */
    FLOOR_MULT: 1.05,
    /** A candidate needs a transfer budget of at least value × BUDGET_RATIO. */
    BUDGET_RATIO: 0.9,
    /** Rival fee = value × (FEE_MIN + rng × FEE_SPREAD); wage = demand × (1 + rng × WAGE_SPREAD). */
    FEE_MIN: 0.95,
    FEE_SPREAD: 0.2,
    WAGE_SPREAD: 0.1,
  },

  /** The player picks between two clubs the seller accepts (rival vs human, pre-contract vs renewal). */
  PREFERENCE: {
    WAGE: 0.45,
    PRESTIGE: 0.35,
    STARTER: 0.2,
    /** Wage term saturates at this multiple of his demand. */
    WAGE_CAP: 1.5,
  },

  /** Pre-contract with an AI player whose contract ends within this many days (D2). */
  PRE_CONTRACT_DAYS: 183,

  LOAN: {
    /** Fewer days than this to the season end → the loan runs to the next season's end. */
    SHORT_SEASON_DAYS: 60,
    /** The parent club counts this share of the wage it no longer pays. */
    WAGE_WEIGHT: 0.5,
    /**
     * Share of the wage the parent wants covered: BASE + SLOPE × relative strength, within
     * MIN..MAX (an average squad player: 75%; a weak one: 40%).
     */
    SHARE_BASE: 0.75,
    SHARE_SLOPE: 0.5,
    SHARE_MIN: 0,
    SHARE_MAX: 1,
    /** A player above the squad average also costs value × this × strength per season. */
    FEE_PER_STRENGTH: 0.04,
    SEASON_WEEKS: 40,
    /** Max age of a young loanee (any club lends him when he is not a starter). */
    YOUNG_AGE: 23,
    /** Daily chance per loan-listed player that an AI club bids. */
    BID_CHANCE: 0.35,
    /** Share of the wage AI borrowers offer: MIN..1 in steps of 0.1. */
    BID_MIN_SHARE: 0.5,
  },

  /** Renewing a loan for one more season (12.29, `.claude/rules/game/negotiation.md` → "Renovação de empréstimo"). */
  LOAN_RENEWAL: {
    /** The offer comes this many days before the loan ends, and can be answered until the day before. */
    LEAD_DAYS: 14,
    /** The contract must run at least this many days past the current return date. */
    MIN_CONTRACT_EXTRA_DAYS: 60,
    /** Out on loan: the borrower asks to keep him when he played this share of its matches, or rated this well. */
    MIN_APPS_SHARE: 0.4,
    MIN_RATING: 6.8,
    /** Fewest matches for a rating to count. */
    MIN_RATED_APPS: 5,
  },
} as const;
