/** Contract constants (`docs/superpowers/specs/2026-09-30-contracts-design.md`). */
export const CONTRACT_CONFIG = {
  /** Days after a renewal before the same player can be renewed again (report: renewing over and over). */
  RENEW_COOLDOWN_DAYS: 180,
  /** Initial contract length (years) by age: [min, max] inclusive. */
  INITIAL_YEARS: { young: [3, 5], prime: [2, 4], veteran: [1, 2] } as const,
  YOUNG_MAX_AGE: 23,
  PRIME_MAX_AGE: 29,
  /** Accepted offer length. */
  MIN_YEARS: 1,
  MAX_YEARS: 5,
  /** A contract may not run past this age. */
  MAX_CONTRACT_AGE: 36,
  /** Demand multiplier: 1 + clamp(rating - teamAvg, 0, IMPORTANCE_CAP) * IMPORTANCE_WEIGHT. */
  IMPORTANCE_CAP: 1.5,
  IMPORTANCE_WEIGHT: 0.3,
  /** x1.15 for a player <= YOUNG_MAX_AGE rated at or above the team average. */
  YOUNG_RISING_BONUS: 1.15,
  /** AI renews if rating >= teamAvg - this, and age < AI_RENEW_MAX_AGE. */
  AI_RENEW_RATING_MARGIN: 0.3,
  AI_RENEW_MAX_AGE: 33,
  /** AI renewal length by age (years). */
  AI_RENEW_YEARS: { young: 3, prime: 2, veteran: 1 },
  /** Rollover treats a contract ending within this many days as expiring (calendar drift). */
  ROLLOVER_GRACE_DAYS: 60,
  /** An AI club renews a key player (its 11 best) when his contract has this many days left or fewer. */
  EARLY_RENEW_DAYS: 365,
  /** How many of the squad's best count as key players. */
  EARLY_RENEW_KEY_PLAYERS: 11,
  /** A key player signs early this often; the others run the contract down and can be approached. */
  EARLY_RENEW_CHANCE: 0.85,
  /** Every AI club looks at its contracts once in this many days. */
  EARLY_RENEW_CYCLE_DAYS: 28,
  /** A club that would drop below this many players keeps its best expiring ones. */
  MIN_SQUAD_AFTER_EXPIRY: 18,
  /** Inbox warning: days before the league's season end. */
  WARNING_DAYS_BEFORE: 90,
  /** AI clubs refill to this many players after the rollover expiries. */
  MIN_SQUAD_AI: 24,
  /** Refill keeps the wage bill this far (share of the cap) below the "tight" threshold. */
  REFILL_HEADROOM: 0.03,
  /** Contract length (years) of a filler youngster. */
  YOUTH_CONTRACT_YEARS: 3,
  /** AI clubs that try the free pool each day. */
  FREE_AGENT_CLUBS_PER_DAY: 10,
  /** A free agent this old or older (no AI club signs him) retires after this many days unsigned. */
  FREE_VETERAN_RETIRE_DAYS: 60,
  /** A free agent from this age up to the veteran age leaves the pool after this many days (others: a year). */
  FREE_SENIOR_AGE: 30,
  FREE_SENIOR_DAYS: 180,
  /**
   * Renewal at his own club (report, 12.28.5): the demand starts from the current wage. It never asks more than
   * current × (1 + cap of the club's natural tier) nor less than current × RENEWAL_FLOOR.
   */
  RENEWAL_RAISE_CAP: { LOW: 0.15, MEDIUM: 0.25, HIGH: 0.4, ELITE: 0.4 },
  /**
   * A breakout (prodigy, great form, world top 25, an individual season award) lifts the renewal cap to this
   * (tester report 0a3f6cd5; 1.0 until 12.62.1, user report: everyone with an award asked double).
   */
  RENEWAL_BREAKOUT_CAP: 0.5,
  /** Only an individual award counts as a breakout: the team of the season (× 1.10) does not. */
  AWARD_BREAKOUT_MIN_MULT: 1.12,
  RENEWAL_FLOOR: 0.9,
  /** A free agent asks less the longer he waits: × (1 − FREE_WAIT_DISCOUNT × min(1, days in the pool / FREE_WAIT_DAYS)). */
  FREE_WAIT_DISCOUNT: 0.25,
  FREE_WAIT_DAYS: 90,
  /** A free agent of 31+ asks 8% less per year over 30, at most 40% (report: veterans without a club asked too much). */
  FREE_VETERAN_FROM: 30,
  FREE_VETERAN_PER_YEAR: 0.08,
  FREE_VETERAN_MAX: 0.4,
} as const;

/**
 * AI clubs never sign a player this old or older (market buys, the daily free-agent hire, the
 * rollover refill): past it he is only waiting to retire.
 */
export const AI_SIGN_MAX_AGE = CONTRACT_CONFIG.AI_RENEW_MAX_AGE + 2;

/** The human club's cap: most clubs start the world at 30, so the human gets room to sign before selling. */
export const HUMAN_MAX_SQUAD = 36;
