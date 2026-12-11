/**
 * Achievements of a career (`.claude/rules/game/achievements.md`): one file per save,
 * `saves/{id}/achievements.json`. Only the human manager; absent = nothing unlocked.
 */

export const ACHIEVEMENT_CATEGORIES = ["titles", "wins", "matches", "youth", "market", "finances", "career", "squad"] as const;
export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

export const MANAGER_ATTRIBUTES = ["motivation", "tactics", "youth", "negotiation", "discipline"] as const;
export type ManagerAttribute = (typeof MANAGER_ATTRIBUTES)[number];
export type ManagerAttributes = Record<ManagerAttribute, number>;

export type AchievementTier = "bronze" | "silver" | "gold" | "secret";

export const TRACK_IDS = [
  "league_titles", "cup_titles", "continental_titles", "promotions",
  "wins", "win_streak", "unbeaten_run", "thrashings",
  "comebacks", "ten_men_wins", "shootout_wins", "derby_wins", "national_wins", "career_earnings", "bets_profit", "bets_exact",
  "youth_promoted", "young_award", "trial_reveals",
  "sales_profit", "big_signing", "free_starter",
  "balance", "stadium", "facilities",
  "seasons", "clubs", "ranking", "manager_awards",
  "top_scorer", "league_unbeaten",
] as const;
export type TrackId = (typeof TRACK_IDS)[number];

export const SECRET_IDS = [
  "fortress", "cheapest_champion", "keeper_goal", "sacked_early", "double", "treble", "great_escape", "nine_men",
  "seven_up", "bounce_back", "last_gasp", "humbled", "perfect_month", "one_club", "wall", "world_champion", "against_homeland", "bet_longshot",
] as const;
export type SecretId = (typeof SECRET_IDS)[number];

/** Unlock key: `<track>:<tier>` or `secret:<id>`. */
export type AchievementKey = `${TrackId}:${"bronze" | "silver" | "gold"}` | `secret:${SecretId}`;

export const FRAMES = ["none", "bronze", "silver", "gold", "legend"] as const;
export type Frame = (typeof FRAMES)[number];
/** One badge per category (a gold in it) plus `mystery` (any secret). */
export type Badge = AchievementCategory | "mystery";

export interface ManagerProfile {
  frame: Frame;
  badges: Badge[];
  /** A track whose gold gives the displayed title. */
  title: TrackId | null;
  /** A few lines the manager writes about himself (tester report, 8.9.38): plain text, up to 280 characters. */
  bio?: string;
}

/** The three decorations that are unlocked by points. */
export type DecorItem = "banner" | "flag" | "mosaic";
export type DecorPalette = "club" | "inverted" | "black_gold" | "blue_white" | "green_yellow" | "custom";
/** Free designs, then the ones bought with the manager's money (9.1, `decorShop.ts`). */
export type MosaicPattern =
  | "stripes" | "check" | "crest" | "star"
  | "heart" | "ball" | "bolt" | "diagonal" | "waves" | "diamonds"
  | "crown" | "trophy" | "lion" | "eagle" | "flame" | "castle"
  | "titles";
/** Pattern of the banner along the pitch edge (9.1): plain is free, the others are bought. */
export type BannerPattern = "plain" | "check" | "pinstripe" | "chevron";
/** Absent palette/pattern = the club's colours in stripes (8.9.10); `colors` only with the "custom" palette. */
export interface StadiumDecor {
  banner: boolean;
  flag: boolean;
  mosaic: boolean;
  palette?: DecorPalette;
  colors?: [string, string];
  pattern?: MosaicPattern;
  bannerPattern?: BannerPattern;
  /**
   * Set by the match setup only: the decoration items the manager owns (`DecorItemId`, 9.1), so the pitch draws the
   * legendary effects, and his league titles at the club (the stars of the "titles" mosaic).
   */
  owned?: string[];
  titleStars?: number;
}

/** Counters the day step accumulates (career-wide unless noted). */
export interface AchievementCounters {
  matches: number;
  wins: number;
  winStreak: number;
  bestWinStreak: number;
  unbeaten: number;
  bestUnbeaten: number;
  cleanStreak: number;
  bestCleanStreak: number;
  lossStreak: number;
  thrashings: number;
  comebacks: number;
  tenMenWins: number;
  shootoutWins: number;
  derbyWins: number;
  /** Wins with the national team he coaches (Etapa 41b); absent = 0. */
  nationalWins?: number;
  salesProfit: number;
  biggestSigning: number;
  /** League run without defeat in the current season (reset at the rollover / club change). */
  leagueUnbeaten: number;
  bestLeagueUnbeaten: number;
  bestRank: number | null;
  youngAwards: number;
  topScorers: number;
}

/** The current league season of the club (reset at the human club's rollover and at a club change). */
export interface SeasonTrack {
  squadId: string;
  played: number;
  lost: number;
  homeLost: number;
}

export interface ClubBaseline {
  baseCapacity: number;
  baseBalance: number;
  /** Facility item id → level on arrival. */
  baseFacilityLevels: Record<string, number>;
  seasons: number;
}

export interface AchievementsState {
  /** Last day counted (idempotency: a retried day adds nothing). */
  lastDay?: string;
  unlocked: Partial<Record<AchievementKey, string>>;
  counters: AchievementCounters;
  season?: SeasonTrack;
  /** Calendar month being tracked for `perfect_month` ("YYYY-MM"). */
  month?: { key: string; played: number; won: number };
  attributes: ManagerAttributes;
  /** Titles of the manager already turned into attribute points. */
  titlesSeen: number;
  /** Fee the manager paid for a player (sale profit). */
  paid: Record<string, number>;
  /** Free signings of the manager → starts for the club. */
  freeSignings: Record<string, number>;
  /** Players formed at a club seen in a first team. */
  promotedIds: string[];
  /** Awards already counted ("<league>:<season>:<kind>"). */
  awardsSeen: string[];
  /**
   * Per club, taken on the first day the manager is seen there (his arrival): stadium capacity, balance and the
   * level of each facility item — the finance tracks count only what he built on top. Seasons completed.
   */
  clubs: Record<string, ClubBaseline>;
  spent: number;
  /**
   * Shop purchases: the last day of each item, the season it was bought in (`league:year`; once per season) and how
   * many times (each raises its price).
   */
  bought: {
    created?: string; legend?: string;
    createdSeason?: string; legendSeason?: string;
    createdCount?: number; legendCount?: number;
    /** Season (`league:year`) of the last legend brought back for money (one per season). */
    legendMoneySeason?: string;
  };
  /**
   * The legend roulette's pending result (8.9.34): paid and drawn, waiting for "bring him" or a new spin. Only the
   * current season's counts; `paid` is every point spent on this draw (the price and the point re-spins).
   */
  legendSpin?: {
    season: string;
    id: string;
    tier: "normal" | "rare" | "epic" | "legend" | "super";
    rerolls: number;
    paid: number;
  };
  /** Shop purchases, oldest first (the history on the shop tab). */
  purchases?: ShopPurchase[];
  /** Saved-lineup slots unlocked for the match with points (E, F; 12.61), kept for the whole career. */
  presetSlots?: ("E" | "F")[];
  /** Points from the campaign (titles, stages, objective, awards): total and the events counted, by key. */
  campaign?: { points: number; seen: string[] };
  profile: ManagerProfile;
  decor: StadiumDecor;
}

/** One shop purchase: the player who came in, for the history. `fromId` is the retired legend's id. */
export interface ShopPurchase {
  item: "created" | "legend";
  date: string;
  playerId: string;
  name: string;
  position: string;
  price: number;
  fromId?: string;
}

/** One line of the screen (`GET /achievements`). */
export interface TrackView {
  id: TrackId;
  category: AchievementCategory;
  attribute: ManagerAttribute;
  value: number;
  thresholds: [number, number, number];
  unlocked: Partial<Record<"bronze" | "silver" | "gold", string>>;
}

export interface SecretView {
  id: SecretId;
  attribute: ManagerAttribute;
  /** Absent while locked: the screen shows "???". */
  unlocked?: string;
}
