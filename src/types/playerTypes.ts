import type { ClubFacilities } from "@/types/facilityTypes";
import type { StaffRecord } from "@/types/staffTypes";
import type { FamiliarityLevels } from "@/types/familiarityTypes";
import type { ClubMoraleState, PlayerMoraleLog, SquadStatus } from "@/types/moraleTypes";
import type { Personality, PersonalityView } from "@/types/personalityTypes";
import type { ScoutView } from "@/types/scoutingTypes";
import type { PlayerAward } from "@/types/awardTypes";
import type { RegistrationList } from "@/types/registrationTypes";

export interface PlayerStatsRecord {
  passing: number;
  vision: number;
  finishing: number;
  dribbling: number;
  speed: number;
  acceleration: number;
  tackling: number;
  pressing: number;
  stamina: number;
  heading: number;
  strength: number;
  reflex: number;
  jump: number;
  /** Mental attributes (`.claude/rules/game/mental.md`): read by nothing in the match engine yet. */
  decisions: number;
  composure: number;
  flair: number;
  anticipation: number;
}

interface PlayerProfile {
  summary: string;
  archetype: string;
}

/** Standing bars of a player, each 0..10 (`.claude/rules/game/standing.md`). */
export interface PlayerStanding {
  fans:  number;
  club:  number;
  world: number;
}

export interface PlayerSeasonLog {
  appearances: number;
  goals:       number;
  assists:     number;
  shots:       number;
  passesCompleted: number;
  passesAttempted: number;
  tackles:     number;
  interceptions: number;
  avgRating:   number;
  /** Last 5 match ratings (0–10), newest last. */
  recentRatings: number[];
  trainingSessions: number;
  fitness:     number;
  morale:      number;
  /**
   * Accumulated fatigue (minutes-equivalent), decaying with a half-life — see
   * `.claude/rules/game/fitness.md` and `src/Domain/fitness/fitness.ts`. High load slows daily
   * `fitness` recovery and raises in-match energy drain (`drainMultiplier`). Absent means 0 (a
   * fresh/never-tracked player) — not written by older saves, no migration needed per
   * `CLAUDE.md`'s prototype rule.
   */
  load?: number;
  /** National-cup games only (the fields above are the season total, league + cup). */
  cup?: { appearances: number; goals: number; assists: number };
  /** Continental competition games only (ucl/uel/lib/sud) — the fields above are the season total. */
  continental?: { appearances: number; goals: number; assists: number };
  /**
   * Youth competition (under-21 / under-19) games only — OUTSIDE the season totals above (unlike
   * cup/continental, which are inside them): rankings, stars, history and form never see them.
   */
  youthCup?: { appearances: number; goals: number; assists: number; ratingSum: number };
  /** National-team games this season — OUTSIDE the season totals, like `youthCup` (`national-teams.md`). */
  national?: import("@/types/nationalTypes").NationalSeasonLog;
  /**
   * Cards this season, all competitions together (league + cup + continental share one count —
   * `.claude/rules/game/discipline.md`). A second yellow adds one yellow and one red. Absent = 0.
   */
  yellowCards?: number;
  redCards?: number;
  /**
   * Injuries this season (match + training) and the days out they cost, counted on the day each
   * injury happens (`returnDate − date`; only the extension when it lengthens a current injury).
   * Absent = 0. Feeds the career rows (`.claude/rules/game/history.md`).
   */
  injuries?: number;
  daysInjured?: number;
  /** Matches he was the best player of (`matchMvp`), all competitions. Absent = 0. */
  mvps?: number;
}

export function emptySeasonLog(): PlayerSeasonLog {
  return {
    appearances: 0, goals: 0, assists: 0, shots: 0,
    passesCompleted: 0, passesAttempted: 0, tackles: 0, interceptions: 0,
    avgRating: 0, recentRatings: [], trainingSessions: 0, fitness: 75, morale: 70,
  };
}

/** Development points accumulated per attribute. Persisted on the player. */
export interface DevelopmentProgress {
  passing:      number;
  vision:       number;
  finishing:    number;
  dribbling:    number;
  speed:        number;
  acceleration: number;
  tackling:     number;
  pressing:     number;
  stamina:      number;
  heading:      number;
  strength:     number;
  reflex:       number;
  jump:         number;
  decisions:    number;
  composure:    number;
  flair:        number;
  anticipation: number;
}

export function emptyDevelopmentProgress(): DevelopmentProgress {
  return {
    passing: 0, vision: 0, finishing: 0, dribbling: 0,
    speed: 0, acceleration: 0, tackling: 0, pressing: 0,
    stamina: 0, heading: 0, strength: 0,
    reflex: 0, jump: 0,
    decisions: 0, composure: 0, flair: 0, anticipation: 0,
  };
}

/** Fixed-wage contract (`src/Domain/contracts`). `until` is the last day of a league season. */
export interface PlayerContract {
  until: string;
  /** Weekly wage in EUR, fixed for the whole contract. */
  wage: number;
  /** Game date of the last renewal: another one waits `CONTRACT_CONFIG.RENEW_COOLDOWN_DAYS` (report). */
  renewedOn?: string;
  /** Productivity contract (12.32, players of 30+): EUR paid per official match played and per goal (`productivity.ts`). */
  bonus?: ContractBonus;
}

/** The variable part of a productivity contract, EUR. */
export interface ContractBonus {
  appearance: number;
  goal: number;
}

/** The two traits the assistant can work on (`.claude/rules/game/personality.md` → "Mentalidade"). */
export type MentoredTrait = "professionalism" | "temperament";

/** Official games played for the club against the games he needs. */
export interface SettlingState {
  games: number;
  need: number;
}

export interface RosterPlayer {
  /** Found in a youth trial (`.claude/rules/game/youth.md` → "Peneira de jovens"): kept for good. */
  trialOf?: import("@/types/youthTrialTypes").TrialOrigin;
  /** The day his trial paid off (counted once). */
  trialRevealed?: { kind: import("@/types/youthTrialTypes").TrialReveal; on: string };
  id: string;
  name: string;
  age: number;
  squadId: string;
  preferredFoot: "left" | "right";
  positions: string[];
  stats: PlayerStatsRecord;
  profile: PlayerProfile;
  seasonLog?: PlayerSeasonLog;
  progress?: DevelopmentProgress;
  /** When set (e.g. from data pipeline), used for scout / UI. */
  nationality?: string | null;
  /** Second nationality won by naturalization (`.claude/rules/game/naturalization.md`): the club's country. */
  secondNationality?: string;
  /** Naturalization in progress: the country and the day it ends. */
  naturalization?: { country: string; since: string; until: string };
  /** Date of birth, YYYY-MM-DD (from the data pipeline). Absent = unknown. */
  birthDate?: string;
  /** Height in centimetres (from the data pipeline). Absent = unknown. */
  heightCm?: number;
  /** Cached best weighted score across all specific roles in the player's main role.
   *  Recomputed when stats change (see PlayerDevelopment.applyDevelopment). */
  overallAvg?: number;
  /**
   * Active injury (`src/Domain/injury/injury.ts`). Absent means healthy. The day advance clears
   * this once `date >= returnDate` (`clearHealed`) — a player is `isInjured` for any date strictly
   * before `returnDate`.
   */
  injury?: { severity: "light" | "medium" | "severe"; returnDate: string };
  /**
   * Match ban still to serve (`src/Domain/discipline/discipline.ts`). One match is served each
   * time the club plays an official match. Absent = available. Carries over the season rollover.
   */
  suspension?: { matches: number };
  /** Current contract. Assigned at career creation and on every signing/renewal. */
  contract?: PlayerContract;
  /** Reborn academy star (+30% DP while young). */
  reborn?: RebornMark;
  /** How he reached his current club (`.claude/rules/game/history.md`). */
  /** In the assistant's work on his mentality (human club only). */
  mentoring?: { trait: MentoredTrait; since: string; progress: number };
  /** Points gained in that work: he keeps them wherever he goes. Positive = better. */
  personalityGrowth?: Partial<Record<MentoredTrait, number>>;
  /** New signing still settling in (`.claude/rules/game/settling.md`); absent = settled. */
  settling?: SettlingState;
  arrival?: PlayerArrival;
  /** Academy players: Monday overall snapshots (newest last), for the trend column (`youthTraining.ts`). */
  youthTrend?: { date: string; overall: number }[];
  /** Closed seasons (and partial stints), oldest first (`.claude/rules/game/history.md`). */
  history?: PlayerHistoryRow[];
  /**
   * Sell-on clause (`.claude/rules/game/negotiation.md`): `pct`% of the next fee he leaves for goes
   * to `clubId`. Paid and cleared on that transfer.
   */
  sellOn?: SellOnClause;
  /**
   * On loan at the squad he is in (`.claude/rules/game/negotiation.md`). The contract stays the
   * parent club's; the borrowing club pays `wageShare` (0..1) of the wage. Returns at `until`.
   */
  loan?: PlayerLoan;
  /**
   * Sold with the buyer's window closed (`DeferredTransfer`): the human club he joins when the window
   * opens. Until then nobody else buys, loans, releases or trims him.
   */
  deferredTo?: string;
  /** The human club that sold him and the last day it cannot buy him back (`Domain/transfer/formerClub.ts`). */
  formerClub?: { squadId: string; until: string };
  /**
   * Market-value boost of a season award (`.claude/rules/game/awards.md`), until the next rollover
   * of his league. Never read by the engine.
   */
  awardBoost?: { season: string; league: string; mult: number };
  /**
   * Standing bars 0..10 (with the fans, at the club, in the world), written every Monday
   * (`.claude/rules/game/standing.md`). They move the market value; absent = neutral.
   */
  standing?: PlayerStanding;
  /** Best level of his career, updated at each rollover of his club (`withPeakLevel`). */
  peakLevel?: number;
  /**
   * Morale 0..100 (`.claude/rules/game/morale.md`). Human club only; absent = the neutral start
   * (65). AI clubs never store it and play at the neutral value.
   */
  morale?: number;
  /** Role in the squad chosen by the manager (human club only); absent = the suggested one. */
  squadStatus?: SquadStatus;
  /** Morale bookkeeping: minutes window, 7-day trend, talks (human club only). */
  moraleLog?: PlayerMoraleLog;
  /**
   * Personality override (`.claude/rules/game/personality.md`). The game never writes it: the
   * traits are derived from the id (`personalityOf`). Tests and future curated data only.
   */
  personality?: Personality;
  /**
   * Screen-only view of the personality of a player outside the human club, blurred by the chief
   * scout (`obscurePlayer`). Never read by the engine or the day advance.
   */
  personalityView?: PersonalityView;
  /**
   * On duty with his national team (`.claude/rules/game/national-teams.md`): unavailable for the club, does not
   * train at the club, from `from` to `until` (both inclusive). Removed when he returns.
   */
  nationalDuty?: import("@/types/nationalTypes").NationalDuty;
  /** Permanent national-team career (caps, goals, titles). */
  national?: import("@/types/nationalTypes").NationalCareer;
  /**
   * Screen-only: how well the human manager knows this player (`.claude/rules/game/scouting.md`),
   * set on API responses together with the blurred stats. Never stored, never read by the engine.
   */
  scoutView?: ScoutView;
  /**
   * Natural position fixed by curated data (`data_process/curated/playerCorrections.json`,
   * `.claude/rules/game/positions.md`). Ignored unless it is in the player's main line; when valid
   * it replaces the attribute-derived natural role and the overall is that role's score.
   */
  naturalPosition?: DetailedRole;
  /**
   * Club whose academy formed the player when the id does not say it (a scouted prospect signed for
   * the academy, an accepted reborn). Counts as formed at the club (`.claude/rules/game/registration.md`).
   */
  academyOf?: string;
  /**
   * Human academy only: he reached the age limit at the rollover and waits for the manager's call (promote, list for
   * sale or loan, release) until `until`; then he leaves as a free agent (`.claude/rules/game/youth.md` → "Formandos").
   */
  graduating?: { until: string };
  /** Human club only: OVR every Monday, the last 26 weeks (`src/Domain/development/devHistory.ts`). */
  devHistory?: DevHistoryPoint[];
  /** Human club only: the last 30 attribute changes with their source (`devHistory.ts`). */
  devLog?: DevLogEntry[];
}

/** One weekly OVR snapshot (0..10 scale). */
export interface DevHistoryPoint { date: string; ovr: number }

/** Where an attribute change came from: a match, a training session, or the age decline. */
export type DevLogSource = "match" | "training" | "age";

/** One attribute change of a day (`delta` in tenths of the 0..10 scale). */
export interface DevLogEntry { date: string; stat: string; delta: number; source: DevLogSource }

/** The 14 detailed positions (`src/Data/roles.json`). */
export type DetailedRole =
  | "GK" | "CB" | "LB" | "RB" | "LWB" | "RWB" | "CDM" | "CM" | "CAM" | "LM" | "RM" | "LW" | "RW" | "ST";

export interface SellOnClause {
  clubId: string;
  clubName: string;
  /** 10, 20 or 30. */
  pct: number;
}

export interface PlayerLoan {
  fromClubId: string;
  fromClubName: string;
  /** ISO date the player goes back. */
  until: string;
  /** Share of the wage the borrowing club pays, 0..1. */
  wageShare: number;
}

export interface ClubFinances {
  broadcasting: number;
  commercial: number;
  total: number;
  budget: number;
  followers: number;
}

/** AI club financial tier (`src/Domain/aiFinance`). Never set on the human club. */
export type FinancialTier = "LOW" | "MEDIUM" | "HIGH" | "ELITE";

export interface ClubVenue {
  name: string;
  city: string;
  capacity: number;
  surface?: string;
}

interface ClubCoach {
  id: number;
  name: string;
  firstname?: string | null;
  lastname?: string | null;
  age?: number | null;
  nationality?: string | null;
  points?: number;
}

export interface Squad {
  /** The human seat that founded this club (`.claude/rules/game/own-club.md`); stays when the club goes back to the AI. */
  foundedBy?: { seatId: string; on: string; left?: string };
  /** Ticket price multiplier set by the president (0.5–2.0); absent = 1. */
  ticketPriceMult?: number;
  /** Club members of a human club (`src/Domain/members/members.ts`); absent = none yet (AI clubs never have it). */
  members?: import("@/types/membersTypes").ClubMembers;
  /** Youth trial reveals of the club: more and better youngsters come to its trials. */
  trialFame?: number;
  id: string;
  name: string;
  /** Three-letter short name (curated data, or the founder's choice). */
  shortName?: string;
  colors: [string, string];
  money: number;
  players: RosterPlayer[];
  /** Filesystem / URL segment (e.g. atletico_mineiro); may differ from `id` (e.g. squad__001). */
  slug?: string;
  /** Set when listing squads from save paths (…/squads/{leagueSlug}/…). */
  leagueSlug?: string;
  /**
   * Bumped by every `SaveService.moveSquad`. If a move's delete of the old file
   * fails, both copies exist; the squad index keeps the one with the higher rev.
   */
  membershipRev?: number;
  /** Club country from squad data; used as nationality fallback in scout. */
  country?: string;
  finances?: ClubFinances;
  /**
   * AI clubs only: financial tier, written at each season rollover (performance + promotion /
   * relegation). Until the club's first rollover it is absent and the tier is derived from income
   * (`financialTierOf`).
   */
  financialTier?: FinancialTier;
  /**
   * AI clubs only: transfer money left this season (€). Granted from tier + popularity at each
   * rollover, reduced by fees, partly refilled by sales. Absent = the full seasonal grant
   * (`aiTransferBudgetOf`). AI clubs never use `finances.budget`; the human club only uses that.
   */
  aiTransferBudget?: number;
  venue?: ClubVenue;
  /** Head coach from data pipeline; use `id` for identity when present. */
  coach?: ClubCoach;
  /**
   * Per-club wage multiplier (`src/Domain/finance/wages.ts` — `clubWageFactor`, applied to the
   * shared curve `weeklyWage(rating)`), correcting for the club's actual revenue vs the curve's
   * baseline. Set at career creation and CARRIED FORWARD (not recomputed from scratch) at each
   * season rollover — `carryForwardWageFactor(oldFactor, wageRevenueBasis, newRevenue)` — so a
   * club's bill doesn't snap back to exactly 60% of revenue every season regardless of how it
   * actually spent. Absent means `wageFactorOf` computes it on the fly from the squad's current
   * finances/roster (no history to carry forward from).
   */
  wageFactor?: number;
  /**
   * The `clubAnnualRevenue` (`src/Domain/finance/wages.ts`) used the LAST time `wageFactor` was
   * set — the basis `carryForwardWageFactor` scales from at the next rollover, and the basis
   * `aiClubFinance`'s wage cap reads (`wageRevenueBasisOf`) so the cap and the stored factor's
   * bill agree on the same league-size assumption instead of the cap recomputing revenue with a
   * generic fallback home-game count. Always set together with `wageFactor`.
   */
  wageRevenueBasis?: number;
  /**
   * Technical staff, one professional per role (`src/Domain/staff`). Only the human club writes
   * this; clubs without it (every AI club) use the implicit rating of their financial tier.
   * Present-but-empty role = vacant.
   */
  staff?: StaffRecord;
  /**
   * Club facilities: stadium stands, comfort, training ground, academy (`src/Domain/facilities`).
   * Human club only; AI clubs use the implied level of their financial tier.
   */
  facilities?: ClubFacilities;
  /**
   * Sponsor contracts and offers (`src/Domain/sponsors`, `.claude/rules/game/sponsors.md`). Human club only; absent
   * on a human club = a save from before 12.0, still on the old weekly commercial income.
   */
  sponsors?: import("@/types/sponsorTypes").ClubSponsors;
  /** AI club that had a human manager: the finished sponsor contracts of that time (`historyOnClubLeft`). */
  sponsorHistory?: import("@/types/sponsorTypes").SponsorHistoryEntry[];
  /** The club's bank loan (`src/Domain/finance/bankLoan.ts`). Human club only; the debt never follows the manager. */
  bankLoan?: import("@/types/bankLoanTypes").BankLoan;
  /**
   * Style familiarity 0..100 (`src/Domain/familiarity`). Human club only, set at career creation
   * and moved by daily training; AI clubs store none and follow the implicit rule.
   */
  styleFamiliarity?: FamiliarityLevels;
  /**
   * The human manager's attributes 1..20 (`.claude/rules/game/achievements.md`), a copy kept on his club so
   * every effect (DP of the young, familiarity, fouls) reads the club it acts on. The source is the save's
   * `achievements.json`; the day step writes the copy. Human club only; absent = neutral.
   */
  managerAttributes?: import("@/types/achievementTypes").ManagerAttributes;
  /**
   * Academy players (human club only, `src/Domain/youth`): the yearly intake lands here, not in
   * `players`. They train and age at the rollover but do not play until promoted.
   */
  youth?: RosterPlayer[];
  /** Academy training plan (human club only, `src/Domain/youth/youthTraining.ts`); absent = normal, balanced. */
  youthTraining?: import("@/types/youthTrainingTypes").YouthTrainingPlan;
  /** Academy release rule of the human club (`@/Domain/youth/autoRelease`). */
  youthAutoRelease?: import("@/Domain/youth/autoRelease").YouthAutoRelease;
  /** Development goals of academy players by id (human club only, `src/Domain/youth/youthGoals.ts`). */
  youthGoals?: Record<string, import("@/types/youthTrainingTypes").YouthGoal>;
  /** First-team individual training (human club only): focus and training position per player id. */
  playerTraining?: Record<string, { focus?: import("@/types/youthTrainingTypes").YouthFocus; position?: string }>;
  /**
   * AI clubs only: the formation chosen for the season (`src/Domain/formation/aiFormation.ts`).
   * Recomputed when the season or the roster changes; the human club uses its tactics instead.
   */
  aiFormation?: AiFormationRecord;
  /**
   * Talk requests and promises of the human club (`.claude/rules/game/morale.md`). AI clubs never
   * store it; a club switch clears it (old club) and starts it empty (new club).
   */
  moraleClub?: ClubMoraleState;
  /**
   * Registered players per competition slug (league, cup, continental; never youth competitions),
   * `.claude/rules/game/registration.md`. Absent or stale list = built automatically on first need.
   */
  registrations?: Record<string, RegistrationList>;
}

/** AI club's formation for a season (`chooseAiFormation`). */
export interface AiFormationRecord {
  /** Formation id (one of the ready-made ones). */
  id: string;
  /** Season key the choice was made for (`aiSeasonKey`). */
  season: string;
  /** Hash of the roster ids at the time of the choice — a different roster re-chooses. */
  roster: number;
  /** Mean slot value of the chosen XI (compared with the opponent's for the underdog shape). */
  level: number;
  /** Defensive shape played against a much stronger opponent; absent = keep `id`. */
  defensive?: string;
  /** Second-best eligible formation ("" = none), the AI's change of shape against a human club (12.47). */
  second?: string;
}

export interface LeagueTeam {
  squadId: string;
  name: string;
  colors: [string, string];
  /** Club file slug from leagueData standings; used for routes and logos when `id` is not league_prefixed. */
  slug?: string;
}

export interface StandingRow extends LeagueTeam {
  mp: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  form: ("W" | "D" | "L")[];
}

export type LeagueZoneColor =
  | "blue"
  | "orange"
  | "cyan"
  | "green"
  | "red"
  | "purple";

export interface LeagueZone {
  id: string;
  label: string;
  color: LeagueZoneColor;
  from?: number;
  to?: number;
  fromEnd?: number;
}

export interface LeagueData {
  slug: string;
  name: string;
  country: string;
  season: string;
  standings: LeagueTeam[];
  zones?: LeagueZone[];
  iso2?: string;
  source?: string;
}

/** A player released at the end of his contract, waiting for a club (`saves/{id}/freeAgents.json`). */
export interface FreeAgent {
  player: RosterPlayer;
  /** Release date (ISO). Free agents leave the world a season after this. */
  since: string;
}

/** Marks the academy player reborn from a retired world-class star (`.claude/rules/game/retirement.md`). */
interface RebornMark {
  fromId: string;
}

/** Minimal record of a retired player (`saves/{id}/retired.json`). */
export interface RetiredPlayer {
  id: string;
  name: string;
  nationality: string | null;
  /** Second nationality won by naturalization. */
  secondNationality?: string;
  positions: string[];
  /** His fixed natural position (`positions.md`), kept from the roster; absent = read from the attributes. */
  naturalPosition?: string;
  preferredFoot: "left" | "right";
  profile: PlayerProfile;
  retiredOn: string;
  squadId: string;
  age: number;
  wasWorldClass: boolean;
  /** Best level of his career (absent on who retired before it was tracked). */
  peakLevel?: number;
  statsAtRetirement: PlayerStatsRecord;
  /** Last season's games / goals for the club (for the inbox line). */
  appearances: number;
  goals: number;
  /** Human club world-class retiree only: reborn offer state. */
  /** Retired from the free-agent pool (not from a squad). */
  freeAgent?: true;
  rebornOffer?: "pending" | "accepted" | "declined" | "expired";
  /** The seat whose club he retired from (the reborn offer is that seat's). */
  rebornSeatId?: string;
  /** The seat that brought him back as a legend (achievements shop): never offered again, to anyone. */
  legendBy?: string;
  /** Day he came back as a legend, and how: the points shop or the money hire of the retired list. */
  legendOn?: string;
  legendVia?: "points" | "money";
  /** Career history at retirement. */
  history?: PlayerHistoryRow[];
  /** National-team career at retirement (`national-teams.md`). */
  national?: import("@/types/nationalTypes").NationalCareer;
  /** A real football legend from Wikidata (`realLegends.json`, 8.9.26), not a retiree of the game's world. */
  real?: { wikidata: string; birthYear: number; ballonDor: number; worldCups: number[]; fame?: number };
}

/** One closed season (or partial stint) of a player at one club. */
/** How a player reached a club: shown in his career. `on` tells two spells at the same club apart. */
export interface PlayerArrival {
  squadId: string;
  kind: "transfer" | "clause" | "free" | "pre_contract" | "academy";
  fee?: number;
  on: string;
}

export interface PlayerHistoryRow {
  /** League season label of the club ("2026-27" / "2027"). */
  season: string;
  squadId: string;
  clubName: string;
  league: string;
  apps: number;
  goals: number;
  assists: number;
  avgRating: number | null;
  cupApps: number;
  cupGoals: number;
  contApps: number;
  contGoals: number;
  /** Cards (all competitions) and injuries / days out at this club this season. */
  yellowCards: number;
  redCards: number;
  injuries: number;
  daysInjured: number;
  /** Matches as the best player (`matchMvp`) at this club this season. Absent = 0. */
  mvps?: number;
  /** "league:<slug>" | "cup:<slug>" | "continental:<slug>". */
  titles: string[];
  /** Stint at a club the player left mid-season (transfer). */
  partial?: true;
  /** Partial row whose stats are still inside the current `seasonLog` (cleared at the next rollover). */
  open?: true;
  /** Stint on loan (`.claude/rules/game/negotiation.md`). */
  loan?: true;
  /** How he arrived, on the first row of a spell at the club. */
  arrival?: PlayerArrival;
  /** Season awards won with this row (`.claude/rules/game/awards.md`). */
  awards?: PlayerAward[];
}
