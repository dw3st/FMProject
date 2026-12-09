import type { ClubMove } from "@/types/pyramidTypes";
import type { YouthMatchLog } from "@/types/youthCompTypes";

// ── Match event ────────────────────────────────────────────────────────────

export interface MatchTeamStats {
  shots:           number;
  passesCompleted: number;
  passesAttempted: number;
  tackles:         number;
  interceptions:   number;
  /** Discipline (`.claude/rules/game-engine/fouls.md`). Optional: older events and quickSim may omit them. */
  fouls?:          number;
  yellowCards?:    number;
  redCards?:       number;
  offsides?:       number;
  /** Shots inside the posts (goal or save); absent in quickSim games and in events from before 12.2. */
  shotsOnTarget?:  number;
  penaltiesAwarded?: number;
  /** Goals scored from in-match penalties (part of the score, never extra). */
  penaltyGoals?:   number;
  /** Aerial play (`.claude/rules/game-engine/aerial.md`). Optional: older events may omit them. */
  crosses?:            number;
  crossesCompleted?:   number;
  /** Aerial duels contested by this team (= duels in the match) / won. */
  aerialDuels?:        number;
  aerialDuelsWon?:     number;
  /** Header goals (part of the score). */
  headerGoals?:        number;
  longBalls?:          number;
  longBallsCompleted?: number;
  /** Set pieces (`.claude/rules/game-engine/set-pieces-play.md`). Optional: older events may omit them. */
  corners?:             number;
  freeKicks?:           number;
  directFreeKickShots?: number;
  /** Goals straight from a direct free kick / from any set piece (penalties included) — part of the score. */
  directFreeKickGoals?: number;
  setPieceGoals?:       number;
  /** Referee errors that hurt this team / VAR checks against it / overturned (`.claude/rules/game/var.md`). */
  refereeErrors?:       number;
  varReviews?:          number;
  varOverturned?:       number;
}

export interface MatchPlayerStats {
  passesAttempted: number;
  passesCompleted: number;
  passesFailed:    number;
  shots:           number;
  goals:           number;
  assists:         number;
  interceptions:   number;
  tackles:         number;
}

export interface Scorer {
  playerId:   string;
  playerName: string;
  team:       "home" | "away";
  goals:      number;
}

export interface StatLevelChange {
  stat:     string;
  delta:    number; // soma do dia em décimos (0,1 = um ponto na tela)
  newValue: number;
}

export interface PlayerDevelopmentChange {
  playerId:   string;
  playerName: string;
  changes:    StatLevelChange[];
}

export interface MatchSubstitution {
  team:           "home" | "away";
  playerOutId:    string;
  playerOutName:  string;
  playerInId:     string;
  playerInName:   string;
  matchMinute:    number;
}

/**
 * One in-match injury (`docs/superpowers/specs/2026-09-28-injuries-design.md` §1 "Na partida").
 * Task 3 (post-match / `advanceDay`) reads these to write `player.injury` with a `returnDate`.
 */
export interface MatchInjury {
  team:        "home" | "away";
  playerId:    string;
  playerName:  string;
  severity:    "light" | "medium" | "severe";
  matchMinute: number;
  /**
   * Energy (0–100) at the moment of injury. Needed for a player removed outright (no subs left)
   * — they never appear in `playerEnergy`/`substitutions` otherwise, so this is the only source
   * for their final in-match energy.
   */
  energy: number;
}

/**
 * One card shown in a match (`docs/superpowers/specs/2026-10-02-fouls-cards-design.md` §3). A second
 * yellow appears as the yellow followed by a red with `secondYellow: true`. Read by the post-match
 * pipeline (`finalizeSquadsAfterMatch`) — suspensions are derived from this list.
 */
export interface MatchCard {
  team:         "home" | "away";
  playerId:     string;
  playerName:   string;
  card:         "yellow" | "red";
  secondYellow: boolean;
  matchMinute:  number;
}

/**
 * One goal of a full-engine match (`.claude/rules/game/awards.md`): absent in quickSim. Data only,
 * nothing in the engine reads it.
 */
export interface MatchGoal {
  /** Roster id of the scorer. */
  playerId: string;
  team: "home" | "away";
  /** Displayed minute (`matchMinute + 1`). */
  minute: number;
  header: boolean;
  setPiece?: "corner" | "free_kick" | "direct_free_kick" | "penalty";
  /** Yards from the shot point to the goal centre (1 decimal). */
  distance: number;
  outsideBox: boolean;
  assistId?: string;
}

export interface MatchEvent {
  kind:          "match";
  fixtureId:     string;
  competition:   string;
  round:         number;
  home:          string;
  away:          string;
  score:         { home: number; away: number };
  teamStats:     { home: MatchTeamStats; away: MatchTeamStats };
  playerStats:   Record<string, MatchPlayerStats>;
  playerRatings: Record<string, number>;
  /** Maps rosterPlayerId → player name. */
  playerNames:   Record<string, string>;
  /** Maps rosterPlayerId → "home" | "away". */
  playerTeams:   Record<string, "home" | "away">;
  scorers:       Scorer[];
  /** Substitutions made during the match, in chronological order. */
  substitutions: MatchSubstitution[];
  /** In-match injuries, in chronological order. Absent/omitted means none occurred. */
  injuries?: MatchInjury[];
  /** Cards, in chronological order. Absent/omitted means none were shown. */
  cards?: MatchCard[];
  /** Goals with minute and shot position: full engine only (absent in quickSim and older events). */
  goals?: MatchGoal[];
  /** Attribute level-ups/downs that occurred this match. */
  developmentChanges: PlayerDevelopmentChange[];
  durationMs:    number;
  /** Knockout only: extra-time goals and shootout (home/away). Absent when decided in 90'. */
  decider?: import("@/types/calendarTypes").MatchDecider;
  /**
   * true when resolved by quickSim (league not followed): playerStats / playerRatings /
   * developmentChanges are empty to keep the day log small. UI must not expect player rows.
   */
  compact?: true;
  /** Roster id of the match's best player (`matchMvp`). Absent: before 12.58 or no ratings. */
  mvp?: string;
  /** Slimmed past `DAY_LOG_KEEP_FULL_DAYS` (`slimDayLog`): result, scorers and the required team numbers only. */
  slim?: true;
  /** Formation id and tactical style of each side (pre-match analyst, report 955c069c). Absent: before 12.35. */
  formations?: { home: string; away: string; homeStyle?: string; awayStyle?: string };
  /** Condition 0..100 of the pitch the match was played on (`matchPitchCondition`). Absent: not tracked. */
  pitchCondition?: number;
  /** Weather drawn for the match (`matchConditions`, `.claude/rules/game/weather.md`). Absent: none (youth, national). */
  weather?: import("@/Domain/matchday/matchConditions").MatchWeather;
  /** Weather the match played with, when it differs from `weather` (roof or neutral venue). Absent = `weather`. */
  weatherEffective?: import("@/Domain/matchday/matchConditions").MatchWeather;
  /** true when a roof kept that weather out (the match played neutral). */
  weatherCovered?: true;
  /** The referee of the match, from the day's appointments (`.claude/rules/game/referees.md`). Absent: none. */
  referee?: import("@/types/refereeTypes").MatchReferee;
  /** Referee errors and VAR checks of the match (`.claude/rules/game/var.md`). Absent: no referee. */
  var?: MatchVarStats;
  /** The AI side came with a game plan against the human manager it studied (`.claude/rules/game/study.md`). */
  study?: import("@/types/studyTypes").MatchStudy;
  /** The AI side changed its plan against the human club without studying him (12.47). Absent: its season plan. */
  aiPlan?: { side: "home" | "away"; kind: "formation" | "style" | "season"; formation: string; style: import("@/types/tacticsTypes").TacticalStyle };
}

/** Referee errors and VAR checks of one match (both teams). `overturned` ≤ `errors` (every overturn fixes an error). */
export interface MatchVarStats { errors: number; reviews: number; overturned: number }

// ── Training event ─────────────────────────────────────────────────────────

export interface TrainingEffect {
  playerId:       string;
  name:           string;
  fitnessDelta:   number;
  trainingPoints: number;
  /** Net DP gained from this training session (only set for players ≤30). */
  dpGained?:      number;
  /** Stat level changes triggered by training DP. Omitted when no levels changed. */
  levelChanges?:  StatLevelChange[];
}

export interface TrainingEvent {
  kind:    "training";
  squadId: string;
  effects: TrainingEffect[];
}

// ── Rest event ─────────────────────────────────────────────────────────────

export interface RestEffect {
  playerId:     string;
  name:         string;
  fitnessDelta: number;
  pointsDelta:  number;
}

export interface RestEvent {
  kind:    "rest";
  squadId: string;
  effects: RestEffect[];
}

// ── Stored variants (disk only — no per-player deltas) ──────────────────────

type StoredTrainingEvent = Omit<TrainingEvent, "effects">;
type StoredRestEvent     = Omit<RestEvent, "effects">;

// ── Transfer event (resolved / API-facing) ──────────────────────────────────

export interface TransferEvent {
  kind:        "transfer";
  transferId:  string;
  playerId:    string;
  playerName:  string;
  fromSquadId: string;
  toSquadId:   string;
  fee:         number;  // raw €
  status:      "accepted" | "rejected";
  reason:      string;
}

// ── Transfer ref (stored on disk — compact pointer to transfers.json) ───────

export interface TransferRef {
  kind:       "transfer_ref";
  transferId: string;
}

// ── Stored on disk: TransferRef instead of full TransferEvent ───────────────

export type StoredDayEvent = MatchEvent | StoredTrainingEvent | StoredRestEvent | TransferRef;

/** A player changing club on the day (Etapa 25, `.claude/rules/game/transfer-windows.md`): fee transfers, loan starts, free signings. */
export interface DayTransfer {
  playerId: string;
  from: string;
  to: string;
  fee: number;
  kind: "transfer" | "loan" | "free" | "pre_contract";
  date: string;
}

export interface StoredDayLog {
  saveId: string;
  date:   string;   // "YYYY-MM-DD"
  events: StoredDayEvent[];
  /** Every player move of the day (checked against the buyer's window by the season smoke). */
  transfers?: DayTransfer[];
  /** Youth-competition games of the day — kept out of `events` so no first-team flow sees them. */
  youthMatches?: YouthMatchLog[];
  /** Each seat's national-team game of the day, by seat (Etapa 41b) — out of `events` like the youth games. */
  nationalMatches?: Record<string, MatchEvent>;
  /** Players fielded (XI or match stats) without being registered for the competition — always 0 (`registration.md`). */
  registrationViolations?: number;
}

// ── API-facing (resolved): full TransferEvent ──────────────────────────────

export type DayEvent = MatchEvent | TrainingEvent | RestEvent | TransferEvent;

export interface DayLog {
  saveId: string;
  date:   string;
  events: DayEvent[];
  /** The asking seat's national-team game of the day (Etapa 41b). */
  nationalMatch?: MatchEvent;
}

/**
 * `POST /api/advance-day/:saveId` response: the seat's flags of the day, never the day's events (read the day log,
 * `GET /api/saves/:saveId/days/:date`).
 */
export interface AdvanceDayResponse {
  saveId: string;
  date:   string;
  newDate: string;
  /** The seat's manager lost his job today. */
  sacked?: true;
  /** Club and national-team offers that arrived today. */
  jobOffers?: number;
  /** The board offered a contract renewal today. */
  renewalOffer?: true;
  /** Present (true) on the day the PLAYER's country rolled its season over. */
  seasonEnded?: true;
  /** Season year that was closed. */
  archiveYear?: number;
  /** Every promotion/relegation of the player's country (seasonEnded days only). */
  moves?: ClubMove[];
  /** The human club's own move, or null when it stayed (seasonEnded days only). */
  playerMove?: ClubMove | null;
  /** League the human club won, or null (seasonEnded days only). */
  playerChampionOf?: string | null;
  playerLeague?: string;
  playerClubId?: string;
  playerClubName?: string;
  /** Achievements unlocked today (`.claude/rules/game/achievements.md`). */
  achievements?: number;
  /** Present (true) when a press conference invite went out today (`.claude/rules/game/press.md`). */
  pressInvite?: true;
}
