import { afterClubGame } from "@/Domain/settling/settling";
import { youthAttributeMult } from "@/Domain/achievements/managerAttributes";
import type { EngineReferee } from "@/types/refereeTypes";
import { moraleDpMult } from "@/Domain/morale/morale";
import { personalDpMult, professionalismDecayMult } from "@/Domain/personality/personality";
import { rebornDpMult } from "@/Domain/retirement/rebornMult";
import { simulateMatch } from "@/GameEngine/Domain/SimulateMatch";
import type { TeamTactics } from "@/GameEngine/Domain/SimulateMatch";
import { matchVarStats, toMatchTeamStats } from "@/Domain/advanceDay/matchTeamStats";
import type { Formation } from "@/GameEngine/types";
import type { Squad } from "@/types/playerTypes";
import type { TurfType } from "@/types/facilityTypes";
import type { WeatherOfMatch } from "@/Domain/matchday/matchWeatherEffect";
import type { Fixture } from "@/types/calendarTypes";
import type {
  MatchEvent,
  MatchTeamStats,
  MatchSubstitution,
  MatchInjury,
  MatchCard,
  MatchGoal,
  Scorer,
  MatchPlayerStats,
  PlayerDevelopmentChange,
} from "@/types/dayLogTypes";
import { applyDevelopment } from "@/GameEngine/PlayerDevelopment";
import { matchDpWeights, mentalWeightsFor, playedRoles } from "@/Domain/development/dpWeights";
import { ensureSeasonLog } from "@/Domain/advanceDay/seasonLog";
import { quickSimMatch, type Rng } from "@/Domain/advanceDay/quickSim";
import { slotRoles } from "@/Domain/advanceDay/matchSimulationLineups";
import { isCupSlug } from "@/Domain/cups/cupIds";
import { isContinentalSlug } from "@/Domain/continental/competitions";
import { applyMatchFitness } from "@/Domain/fitness/fitness";
import { areaMultsOf, staffEffectsOf } from "@/Domain/staff/staff";
import { trainingGroundEffectsOf } from "@/Domain/facilities/facilities";
import { clearHealed, mergeInjury, returnDate as injuryReturnDate, withInjuryCounted } from "@/Domain/injury/injury";
import { applyMatchCards, isUnavailable, serveSuspension } from "@/Domain/discipline/discipline";
import { goalGeometry, sanitizeRecordedGoals } from "@/Domain/awards/goalOfSeason";
import { matchMvp } from "@/Domain/match/mvp";

/** A new match ban from this match's cards (`.claude/rules/game/discipline.md`) — for the inbox. */
interface AppliedSuspension {
  squadId: string;
  playerId: string;
  playerName: string;
  /** Total matches still to serve after this match. */
  matches: number;
}

/**
 * An in-match injury after `player.injury` has been written (`returnDate` computed) — Task 3
 * (`docs/superpowers/archive/2026-09-28-injuries.md`). Callers (e.g. `advanceDay.ts`) use this to
 * build the "injured" inbox message for the human club without recomputing the return date.
 */
interface AppliedInjury extends MatchInjury {
  returnDate: string;
}

/** `stats.stamina` (0–10) is required on the type, but fall back defensively — see fitness.md. */
const DEFAULT_STAMINA = 7;

/**
 * Full match length in minutes — 90, or 120 when a knockout decider is present (it only exists
 * once 90' ended level and extra time was played — see `.claude/rules/match-flow.md`). Stoppage
 * time is not modelled as a stretch of this total (a flat 90/120 is simpler and matches the design
 * doc) — see `computeMinutesPlayed` for how a stoppage-time substitution is still handled without
 * ever crediting 0 minutes to a player who genuinely came on.
 */
function totalMatchMinutes(decider: unknown): number {
  return decider ? 120 : 90;
}

/**
 * Minutes played per roster id, from the set of players who appeared in the match (typically
 * `Object.keys(playerStats)`) and the substitution log, in the order it was recorded — NEVER
 * re-sorted by `matchMinute`, which is not monotonic across halves/extra-time (each phase has its
 * own `MINUTE_OFFSET`, see `.claude/rules/match-flow.md`); the log's own order is what tells us
 * who is actually on the pitch when a later substitution happens. A player never substituted plays
 * the full `totalMinutes`; a substitute's minutes start at their sub-in minute. A player still on
 * the pitch at the final whistle who came on at or after `totalMinutes` (a stoppage-time
 * substitution) is credited at least 1 minute, never 0 — the substitution itself proves they
 * played. Works with an empty substitution list (quickSim: every player in `playerIds` plays
 * `totalMinutes`) and is robust to a player being subbed on and later subbed off again.
 */
export function computeMinutesPlayed(
  playerIds: string[],
  substitutions: Pick<MatchSubstitution, "playerOutId" | "playerInId" | "matchMinute">[],
  totalMinutes: number,
): Record<string, number> {
  const subbedIn = new Set(substitutions.map((s) => s.playerInId));
  // onSince: minute the player has been on the pitch since (absent = not on the pitch).
  const onSince = new Map<string, number>();
  const minutes: Record<string, number> = {};
  for (const id of playerIds) {
    minutes[id] = 0;
    if (!subbedIn.has(id)) onSince.set(id, 0);
  }
  for (const sub of substitutions) {
    const since = onSince.get(sub.playerOutId);
    if (since != null) {
      minutes[sub.playerOutId] = (minutes[sub.playerOutId] ?? 0) + Math.max(0, sub.matchMinute - since);
    }
    onSince.delete(sub.playerOutId);
    onSince.set(sub.playerInId, sub.matchMinute);
  }
  for (const [id, since] of onSince) {
    minutes[id] = (minutes[id] ?? 0) + Math.max(1, totalMinutes - since);
  }
  return minutes;
}

/**
 * The substitution log plus synthetic exits for players who left without a substitute: injured
 * and removed outright (stopped at the injury minute) and sent off (stopped at the red card), so
 * `computeMinutesPlayed` never credits them the full match. Shared by the post-match pipeline and
 * the morale minutes window (`src/backend/moraleWorld.ts`).
 */
export function substitutionsWithExits(
  substitutions: Pick<MatchSubstitution, "playerOutId" | "playerInId" | "matchMinute">[],
  injuries: Pick<MatchInjury, "playerId" | "matchMinute">[],
  cards: Pick<MatchCard, "playerId" | "card" | "matchMinute">[],
): Pick<MatchSubstitution, "playerOutId" | "playerInId" | "matchMinute">[] {
  const subbedOutIds = new Set(substitutions.map((s) => s.playerOutId));
  const injuredOutIds = new Set(injuries.map((inj) => inj.playerId));
  return [
    ...substitutions,
    ...injuries
      .filter((inj) => !subbedOutIds.has(inj.playerId))
      .map((inj) => ({ playerOutId: inj.playerId, playerInId: `__injured_out_${inj.playerId}`, matchMinute: inj.matchMinute })),
    ...cards
      .filter((c) => c.card === "red" && !subbedOutIds.has(c.playerId) && !injuredOutIds.has(c.playerId))
      .map((c) => ({ playerOutId: c.playerId, playerInId: `__sent_off_${c.playerId}`, matchMinute: c.matchMinute })),
  ];
}

export interface MatchSimResult {
  event: MatchEvent;
  updatedHome: Squad;
  updatedAway: Squad;
  /** New injuries this match, with the return date already rolled. Empty when none occurred. */
  injuriesApplied: AppliedInjury[];
  /** Players whose injury cleared today (`clearHealed`) — for the "return" inbox message. */
  healedPlayerIds: string[];
  /** New bans from this match's cards (both clubs). */
  suspensionsApplied: AppliedSuspension[];
  /** Players (both clubs) who served one match of a ban in this match. */
  suspensionsServed: number;
}

/** Payload from a live /match playthrough — advance-day uses this instead of simulating again. */
export interface PlayedMatchRecording {
  fixtureId: string;
  score: { home: number; away: number };
  teamStats: { home: MatchTeamStats; away: MatchTeamStats };
  playerStats: Record<string, MatchPlayerStats>;
  playerRatings: Record<string, number>;
  /** Roster id → engine energy 0–100 at full-time (persisted as `seasonLog.fitness`). */
  playerEnergy: Record<string, number>;
  /** Substitutions made during the match, in chronological order. */
  substitutions: import("@/types/dayLogTypes").MatchSubstitution[];
  /** In-match injuries, in chronological order. */
  injuries?: import("@/types/dayLogTypes").MatchInjury[];
  /** Cards shown, in chronological order (a second yellow = the yellow, then a red). */
  cards?: MatchCard[];
  /** Goals with minute and shot position (validated by `sanitizeRecordedGoals`). */
  goals?: import("@/types/dayLogTypes").MatchGoal[];
  durationMs: number;
  /** Knockout only: extra-time goals and shootout, home/away. Absent when decided in 90'. */
  decider?: import("@/types/calendarTypes").MatchDecider;
  /** Referee errors and VAR checks (`.claude/rules/game/var.md`); absent without a referee. */
  var?: import("@/types/dayLogTypes").MatchVarStats;
  /** Cards shown to the human club's manager in the live match (`var.md` §4). Never from the engine. */
  managerCards?: ManagerCardRecord[];
  /** A live match between two managers (9.6.5): the away manager's cards (`managerCards` is the home one's). */
  awayManagerCards?: ManagerCardRecord[];
  /** The user's manager complained at least once without a card (squad morale +1, `var.md` §4). */
  complaintMorale?: true;
  /** Roster id → slot role each player ended the live match in (position adaptation; unknown roles are ignored). */
  playerRoles?: Record<string, string>;
}

/** A card shown to the human club's manager after a complaint (live match only). */
export interface ManagerCardRecord {
  card: "yellow" | "red";
  minute: number;
  /** 1-based number of the complaint that got it. */
  complaint: number;
}

function finalizeSquadsAfterMatch(
  homeSquad: Squad,
  awaySquad: Squad,
  playerStats: Record<string, MatchPlayerStats>,
  playerRatings: Record<string, number>,
  playerEnergy: Record<string, number> | undefined,
  substitutions: Pick<MatchSubstitution, "playerOutId" | "playerInId" | "matchMinute">[],
  totalMinutes: number,
  isCup: boolean,
  isContinental: boolean,
  matchDate: string,
  injuries: MatchInjury[] = [],
  rng: Rng = Math.random,
  /**
   * quickSim never actually benches an injured player — there is no lineup change, every XI
   * player is simulated for the full match (see `rollSideInjuries` in `quickSim.ts`). The engine,
   * by contrast, really does remove an injured player from play. Default `false` keeps the
   * engine's synthetic sub-out (below); `buildQuickMatchEvent` passes `true` so a quickSim
   * recording's injured players still get full-minutes credit instead of having their clock cut
   * at the injury minute for a substitution that never happened.
   */
  fullMinutesForInjured = false,
  /**
   * Cards shown this match (roster ids). Today only used to stop a sent-off player's clock at the
   * red-card minute (he leaves without a substitute, like an injured player with no bench);
   * suspensions (Etapa 12 part 2) are derived from this list too.
   */
  cards: MatchCard[] = [],
  /** Roster id → slot role played (out of position adapts slowly, `matchDpWeights`); absent = natural. */
  roles: Record<string, string> = {},
): {
  updatedHome: Squad;
  updatedAway: Squad;
  homeDevChanges: PlayerDevelopmentChange[];
  awayDevChanges: PlayerDevelopmentChange[];
  /** New injuries this match, with the return date already rolled — see `AppliedInjury`. */
  injuriesApplied: AppliedInjury[];
  /** Players whose injury cleared today (`clearHealed`) — for the "return" inbox message. */
  healedPlayerIds: string[];
  suspensionsApplied: AppliedSuspension[];
  suspensionsServed: number;
  /** Best player of the match (`matchMvp`), null without ratings. */
  mvp: string | null;
} {
  const mvp = matchMvp(playerRatings, playerStats);
  // Shared across both squads — `playerStats` already combines home + away.
  //
  // A player injured and removed outright (no bench candidate / no subs left) never appears as a
  // `playerOutId` in `substitutions` (that log only covers replaced players) — without a synthetic
  // entry here, `computeMinutesPlayed` would credit them the full match instead of stopping their
  // clock at the injury minute. `playerInId` is a placeholder that never matches a real roster id,
  // so it can't accidentally start tracking a bogus "player" — `computeMinutesPlayed` only reads
  // `minutes[id]` for ids it was given in `playerIds` (now includes injured-removed players — see
  // both collectors, `buildMatchEvent`/`buildPlayedMatchRecording.ts`).
  const minutesSubstitutions = fullMinutesForInjured
    ? substitutions
    : substitutionsWithExits(substitutions, injuries, cards);
  const minutesPlayed = computeMinutesPlayed(Object.keys(playerStats), minutesSubstitutions, totalMinutes);
  const injuryByPlayer = new Map(injuries.map((inj) => [inj.playerId, inj]));
  const injuriesApplied: AppliedInjury[] = [];
  const healedPlayerIds: string[] = [];
  const suspensionsApplied: AppliedSuspension[] = [];
  let suspensionsServed = 0;
  const cardsByPlayer = new Map<string, MatchCard[]>();
  for (const c of cards) cardsByPlayer.set(c.playerId, [...(cardsByPlayer.get(c.playerId) ?? []), c]);

  function applyMatchToSquad(squad: Squad): Squad {
    // Members who did not play recover like a rest day: staff × training ground
    // (`.claude/rules/game/facilities.md`); the post-match fitness of who played is untouched.
    const staffFx = staffEffectsOf(squad);
    const ground = trainingGroundEffectsOf(squad);
    const recoveryMult = staffFx.recoveryMult * ground.recoveryMult;
    return {
      ...squad,
      players: squad.players.map((p0) => {
        // Clear a healed injury BEFORE anything else — a player who returns today plays this
        // match with `injury` absent for the rest of the pipeline (`.claude/rules/game/injuries.md`
        // — Task 1's `clearHealed`, resets `seasonLog.fitness` to `INJURY.RETURN_FITNESS`, which
        // the fitness update below then further adjusts for the match itself).
        if (p0.injury && !clearHealed(p0, matchDate).injury) healedPlayerIds.push(String(p0.id));
        // A ban is served by every official match the club plays — before this match's own cards.
        const served = serveSuspension(p0);
        if (served !== p0) suspensionsServed++;
        const p = clearHealed(served, matchDate);
        let pl = ensureSeasonLog(p);
        let log = { ...pl.seasonLog! };
        const myCards = cardsByPlayer.get(p.id);
        if (myCards) {
          const booked = applyMatchCards(pl, log, myCards);
          pl = booked.player;
          log = booked.log;
          if (booked.banned > 0) {
            suspensionsApplied.push({
              squadId: squad.id, playerId: p.id, playerName: p.name, matches: pl.suspension!.matches,
            });
          }
        }
        const ps = playerStats[p.id];
        const rating = playerRatings[p.id];
        if (ps) {
          log.appearances += 1;
          log.goals += ps.goals;
          log.assists += ps.assists;
          log.shots += ps.shots;
          log.passesCompleted += ps.passesCompleted;
          log.passesAttempted += ps.passesAttempted;
          log.tackles += ps.tackles;
          log.interceptions += ps.interceptions;
          if (p.id === mvp) log.mvps = (log.mvps ?? 0) + 1;
          if (isCup) {
            const c = log.cup ?? { appearances: 0, goals: 0, assists: 0 };
            log.cup = {
              appearances: c.appearances + 1,
              goals: c.goals + ps.goals,
              assists: c.assists + ps.assists,
            };
          }
          if (isContinental) {
            const c = log.continental ?? { appearances: 0, goals: 0, assists: 0 };
            log.continental = {
              appearances: c.appearances + 1,
              goals: c.goals + ps.goals,
              assists: c.assists + ps.assists,
            };
          }
          if (rating != null) {
            const prev = log.avgRating;
            log.avgRating =
              prev === 0
                ? rating
                : +((prev * (log.appearances - 1) + rating) / log.appearances).toFixed(2);
            log.recentRatings = [...(log.recentRatings ?? []), rating].slice(-5);
          }
          // Post-match fitness/load, shared with `/lab`'s congestion carry-over
          // (`lab/fitnessCarry.ts`) via `applyMatchFitness` — see `.claude/rules/game/fitness.md`.
          const endEnergy = playerEnergy?.[p.id];
          const minutes = minutesPlayed[p.id] ?? 0;
          const stamina = p.stats.stamina ?? DEFAULT_STAMINA;
          const updated = applyMatchFitness(log, { age: p.age, stamina, recoveryMult }, { endEnergy, minutes });
          log.fitness = updated.fitness;
          log.load = updated.load;
          log.morale = Math.min(100, log.morale + +(Math.random() * 2).toFixed(1));
        } else {
          // Did not appear in this match (bench/reserve). The daily rest/training loop skips
          // this squad entirely today because it played a fixture — so this is this player's
          // only chance to recover fitness and decay load today, on the same curve as an actual
          // rest day (`.claude/rules/game/fitness.md`).
          const stamina = p.stats.stamina ?? DEFAULT_STAMINA;
          const updated = applyMatchFitness(log, { age: p.age, stamina, recoveryMult }, undefined);
          log.fitness = updated.fitness;
          log.load = updated.load;
        }
        const inj = injuryByPlayer.get(p.id);
        if (inj) {
          // The medic (`src/Domain/staff`) and the human club's physio (`facilities.md`) shorten or
          // lengthen the time out, same draw.
          const rd = injuryReturnDate(matchDate, inj.severity, rng, staffFx.injuryDurationMult * ground.injuryDurationMult);
          injuriesApplied.push({ ...inj, returnDate: rd });
          const merged = mergeInjury(p.injury, { severity: inj.severity, returnDate: rd });
          return { ...(ps ? afterClubGame(pl) : pl), seasonLog: withInjuryCounted(log, matchDate, p.injury, rd), injury: merged };
        }
        return { ...(ps ? afterClubGame(pl) : pl), seasonLog: log };
      }),
    };
  }

  function applyDevelopmentToSquad(
    squad: Squad,
  ): { updatedSquad: Squad; changes: PlayerDevelopmentChange[] } {
    const allChanges: PlayerDevelopmentChange[] = [];
    const { devMult } = staffEffectsOf(squad);
    // A worn training ground (human club only, below 40%) prepares the players worse: × match DP,
    // growth only (`.claude/rules/game/facilities.md`).
    const { matchDevMult } = trainingGroundEffectsOf(squad);
    // Training areas (`.claude/rules/game/staff.md`): growth only, per DP category.
    const areas = areaMultsOf(squad);
    const updatedPlayers = squad.players.map((p) => {
      const rating = playerRatings[p.id] ?? 0;
      const { updatedPlayer, levelChanges } = applyDevelopment(
        p, rating, rating > 0 ? matchDpWeights(p, roles[p.id]) : matchDpWeights(p),
        devMult * matchDevMult * rebornDpMult(p) * personalDpMult(p, moraleDpMult(p))
          * youthAttributeMult(squad.managerAttributes, p.age),
        professionalismDecayMult(p),
        areas,
        mentalWeightsFor(p),
      );
      if (levelChanges) allChanges.push(levelChanges);
      return updatedPlayer;
    });
    return { updatedSquad: { ...squad, players: updatedPlayers }, changes: allChanges };
  }

  const { updatedSquad: devHome, changes: homeDevChanges } = applyDevelopmentToSquad(
    applyMatchToSquad(homeSquad),
  );
  const { updatedSquad: devAway, changes: awayDevChanges } = applyDevelopmentToSquad(
    applyMatchToSquad(awaySquad),
  );

  return {
    updatedHome: devHome,
    updatedAway: devAway,
    homeDevChanges,
    awayDevChanges,
    injuriesApplied,
    healedPlayerIds,
    suspensionsApplied,
    suspensionsServed,
    mvp,
  };
}

function buildScorers(
  playerStats: Record<string, MatchPlayerStats>,
  playerNames: Record<string, string>,
  playerTeams: Record<string, "home" | "away">,
): Scorer[] {
  const scorers: Scorer[] = [];
  for (const [rosterId, ps] of Object.entries(playerStats)) {
    if (ps.goals > 0) {
      scorers.push({
        playerId: rosterId,
        playerName: playerNames[rosterId] ?? rosterId,
        team: playerTeams[rosterId] ?? "home",
        goals: ps.goals,
      });
    }
  }
  scorers.sort((a, b) => b.goals - a.goals);
  return scorers;
}

function rosterNameAndTeamMaps(homeSquad: Squad, awaySquad: Squad): {
  playerNames: Record<string, string>;
  playerTeams: Record<string, "home" | "away">;
} {
  const playerNames: Record<string, string> = {};
  const playerTeams: Record<string, "home" | "away"> = {};
  for (const p of homeSquad.players) {
    playerNames[p.id] = p.name;
    playerTeams[p.id] = "home";
  }
  for (const p of awaySquad.players) {
    playerNames[p.id] = p.name;
    playerTeams[p.id] = "away";
  }
  return { playerNames, playerTeams };
}

/**
 * Build a day-log match event from stats recorded during a live Pixi match (no headless sim).
 */
export function buildMatchEventFromRecording(
  fixture: Fixture,
  homeSquad: Squad,
  awaySquad: Squad,
  recording: PlayedMatchRecording,
  rng: Rng = Math.random,
  /** See `finalizeSquadsAfterMatch` — pass `true` only for a quickSim-produced recording. */
  fullMinutesForInjured = false,
): MatchSimResult {
  const { playerNames, playerTeams } = rosterNameAndTeamMaps(homeSquad, awaySquad);
  const scorers = buildScorers(recording.playerStats, playerNames, playerTeams);
  const goals = sanitizeRecordedGoals(recording.goals, recording.score, homeSquad, awaySquad);

  const { updatedHome, updatedAway, homeDevChanges, awayDevChanges, injuriesApplied, healedPlayerIds, suspensionsApplied, suspensionsServed, mvp } = finalizeSquadsAfterMatch(
    homeSquad,
    awaySquad,
    recording.playerStats,
    recording.playerRatings,
    recording.playerEnergy,
    recording.substitutions ?? [],
    totalMatchMinutes(recording.decider),
    isCupSlug(fixture.competition),
    isContinentalSlug(fixture.competition),
    fixture.date,
    recording.injuries ?? [],
    rng,
    fullMinutesForInjured,
    recording.cards ?? [],
    recording.playerRoles ?? {},
  );

  const event: MatchEvent = {
    kind: "match",
    fixtureId: fixture.id,
    competition: fixture.competition,
    round: fixture.round,
    home: fixture.home,
    away: fixture.away,
    score: recording.score,
    teamStats: recording.teamStats,
    playerStats: recording.playerStats,
    playerRatings: recording.playerRatings,
    playerNames,
    playerTeams,
    scorers,
    substitutions: recording.substitutions ?? [],
    injuries: recording.injuries ?? [],
    ...(recording.cards && recording.cards.length > 0 ? { cards: recording.cards } : {}),
    ...(goals ? { goals } : {}),
    developmentChanges: [...homeDevChanges, ...awayDevChanges],
    durationMs: recording.durationMs,
    ...(recording.decider ? { decider: recording.decider } : {}),
    ...(recording.var ? { var: recording.var } : {}),
    ...(mvp ? { mvp } : {}),
  };

  return { event, updatedHome, updatedAway, injuriesApplied, healedPlayerIds, suspensionsApplied, suspensionsServed };
}

/** What a full-engine match gives, already mapped to roster ids (A = home). */
interface EngineMatch {
  result: ReturnType<typeof simulateMatch>;
  playerStats: Record<string, MatchPlayerStats>;
  playerRatings: Record<string, number>;
  playerEnergy: Record<string, number>;
  playerNames: Record<string, string>;
  playerTeams: Record<string, "home" | "away">;
  scorers: Scorer[];
  substitutions: MatchSubstitution[];
  injuries: MatchInjury[];
  goals: MatchGoal[];
  cards: MatchCard[];
}

export interface EngineMatchSim {
  homeFormation: Formation;
  homeLineup: string[];
  awayFormation: Formation;
  awayLineup: string[];
  tactics?: { A: TeamTactics; B: TeamTactics };
  /** Condition 0..100 of the pitch (`matchPitchCondition`); absent = 90. */
  pitchCondition?: number;
  /** Grass of the pitch (`matchPitch`); absent = natural. */
  turf?: TurfType;
  /** Referee of the day's appointments (`referees.md`): his rigor plays, his name goes to the log. */
  referee?: EngineReferee;
  /** Weather of the match (`matchWeatherOf`): the effective one plays, the drawn one goes to the log. */
  weather?: WeatherOfMatch;
  /** Players each side may name (registration, `computeMatchSimulationLineups().pools`); absent = all. */
  pools?: { home?: Set<string>; away?: Set<string> };
  /** An AI side's morale against a human club (`aiFormMorale`); absent = neutral. */
  aiMorale?: { home?: number; away?: number };
}

function engineMatch(fixture: Fixture, homeSquad: Squad, awaySquad: Squad, sim: EngineMatchSim): EngineMatch {
  // The engine's own candidate pool for bench/substitutes (`buildTeam` in `gameState.ts`) is built
  // from whatever squad is handed to `simulateMatch` — starters injured on the fixture date are
  // already excluded upstream (`computeMatchSimulationLineups`/`resolveUserLineup`), but the BENCH
  // pool otherwise still comes straight from the full roster. Filter injured players out here too,
  // so an injured player is never subbed on mid-match. `homeSquad`/`awaySquad` themselves (used
  // below for name/roster-id mapping and post-match writes) stay the full, unfiltered roster.
  // Not registered for the competition (or over the per-match foreign limit) → never on the bench either.
  const homePool = sim.pools?.home;
  const awayPool = sim.pools?.away;
  const eligibleHome = {
    ...homeSquad,
    players: homeSquad.players.filter((p) => !isUnavailable(p, fixture.date) && (!homePool || homePool.has(p.id))),
  };
  const eligibleAway = {
    ...awaySquad,
    players: awaySquad.players.filter((p) => !isUnavailable(p, fixture.date) && (!awayPool || awayPool.has(p.id))),
  };
  const result = simulateMatch(
    eligibleHome,
    eligibleAway,
    sim.homeFormation,
    sim.awayFormation,
    sim.homeLineup,
    sim.awayLineup,
    {
      knockout: fixture.knockout === true,
      home: fixture.neutral ? null : 'A',
      ...(sim.tactics ? { tactics: sim.tactics } : {}),
      ...(sim.aiMorale ? { morale: { A: sim.aiMorale.home, B: sim.aiMorale.away } } : {}),
      ...(sim.pitchCondition !== undefined ? { pitchCondition: sim.pitchCondition } : {}),
      ...(sim.turf ? { turf: sim.turf } : {}),
      ...(sim.referee ? { referee: sim.referee } : {}),
      ...(sim.weather ? { weather: sim.weather.effective } : {}),
      ...(fixture.aggregate ? { aggregate: { A: fixture.aggregate.home, B: fixture.aggregate.away } } : {}),
      // The human manager's Discipline (`.claude/rules/game/achievements.md`): only his club stores it.
      ...(homeSquad.managerAttributes || awaySquad.managerAttributes
        ? { managerDiscipline: { A: homeSquad.managerAttributes?.discipline, B: awaySquad.managerAttributes?.discipline } }
        : {}),
    },
  );

  const nameToRosterId = new Map<string, string>();
  for (const rp of [...homeSquad.players, ...awaySquad.players]) {
    nameToRosterId.set(rp.name, rp.id);
  }
  const engineIdToRosterId = new Map<number, string>();
  // Map players still on pitch at full time
  for (const gp of result.players) {
    const rosterId = nameToRosterId.get(gp.name);
    if (rosterId) engineIdToRosterId.set(gp.id, rosterId);
  }
  // Also map subbed-off players so their stats and ratings are correctly attributed
  for (const sub of result.substitutions) {
    if (!engineIdToRosterId.has(sub.playerOutId)) {
      engineIdToRosterId.set(sub.playerOutId, sub.playerOutRosterId);
    }
  }
  // Also map players injured and removed outright (no bench candidate / no subs left) — they
  // never appear on the pitch at full time, nor in `substitutions` (that log only covers
  // replaced players), so without this their accumulated stats/rating (still held in the
  // Statistics/PlayerRating stores by engine id — never purged just because a player left the
  // pitch) would silently be dropped from the day-log event.
  for (const inj of result.injuries) {
    if (!engineIdToRosterId.has(inj.playerId)) {
      engineIdToRosterId.set(inj.playerId, inj.playerRosterId);
    }
  }
  // Same for players sent off (removed outright, no substitute).
  for (const c of result.cards) {
    if (!engineIdToRosterId.has(c.playerId)) {
      engineIdToRosterId.set(c.playerId, c.playerRosterId);
    }
  }

  const playerStats: Record<string, MatchPlayerStats> = {};
  for (const [id, stats] of result.playerStats) {
    const key = engineIdToRosterId.get(id);
    if (!key) continue;
    playerStats[key] = {
      passesAttempted: stats.passesAttempted,
      passesCompleted: stats.passesCompleted,
      passesFailed: stats.passesFailed,
      shots: stats.shots,
      goals: stats.goals,
      assists: stats.assists,
      interceptions: stats.interceptions,
      tackles: stats.tackles,
    };
  }

  const playerRatings: Record<string, number> = {};
  for (const [id, rating] of Object.entries(result.playerRatings)) {
    const key = engineIdToRosterId.get(Number(id));
    if (key) playerRatings[key] = rating;
  }

  const playerEnergy: Record<string, number> = {};
  // Players still on pitch at full time
  for (const gp of result.players) {
    const rosterId = engineIdToRosterId.get(gp.id);
    if (rosterId) playerEnergy[rosterId] = Math.max(0, Math.min(100, gp.energy));
  }
  // Subbed-off players — use their energy captured at substitution time
  for (const sub of result.substitutions) {
    const rosterId = sub.playerOutRosterId;
    if (rosterId && !playerEnergy[rosterId]) {
      playerEnergy[rosterId] = Math.max(0, Math.min(100, sub.playerOutEnergy));
    }
  }
  // Injured and removed outright — use their energy captured at the moment of injury.
  for (const inj of result.injuries) {
    const rosterId = inj.playerRosterId;
    if (rosterId && !(rosterId in playerEnergy)) {
      playerEnergy[rosterId] = Math.max(0, Math.min(100, inj.energy));
    }
  }
  // Sent off — energy captured at the red card.
  for (const c of result.cards) {
    const rosterId = c.playerRosterId;
    if (c.card === "red" && rosterId && !(rosterId in playerEnergy)) {
      playerEnergy[rosterId] = Math.max(0, Math.min(100, c.energy));
    }
  }

  const playerNames: Record<string, string> = {};
  const playerTeams: Record<string, "home" | "away"> = {};
  for (const [engId, rosterId] of engineIdToRosterId.entries()) {
    const gp = result.players.find((p) => p.id === engId);
    if (gp) {
      playerNames[rosterId] = gp.name;
      playerTeams[rosterId] = gp.team === "A" ? "home" : "away";
    }
  }
  // Fill names/teams for subbed-off players from substitution records
  for (const sub of result.substitutions) {
    const rosterId = sub.playerOutRosterId;
    if (rosterId && !playerNames[rosterId]) {
      playerNames[rosterId] = sub.playerOutName;
      playerTeams[rosterId] = sub.team === "A" ? "home" : "away";
    }
  }
  // Fill names/teams for injured-and-removed players from the injury log.
  for (const inj of result.injuries) {
    const rosterId = inj.playerRosterId;
    if (rosterId && !playerNames[rosterId]) {
      playerNames[rosterId] = inj.playerName;
      playerTeams[rosterId] = inj.team === "A" ? "home" : "away";
    }
  }
  // ... and for sent-off players from the card log.
  for (const c of result.cards) {
    const rosterId = c.playerRosterId;
    if (rosterId && !playerNames[rosterId]) {
      playerNames[rosterId] = c.playerName;
      playerTeams[rosterId] = c.team === "A" ? "home" : "away";
    }
  }

  const scorers: Scorer[] = [];
  // Check all tracked players (on pitch + subbed off) for goals
  for (const [engId, rosterId] of engineIdToRosterId.entries()) {
    const goals = result.playerStats.get(engId)?.goals ?? 0;
    if (goals > 0) {
      const gp = result.players.find((p) => p.id === engId);
      const name = gp?.name ?? (result.substitutions.find(s => s.playerOutId === engId)?.playerOutName ?? rosterId);
      const team = gp?.team ?? result.substitutions.find(s => s.playerOutId === engId)?.team ?? "A";
      scorers.push({
        playerId: rosterId,
        playerName: name,
        team: team === "A" ? "home" : "away",
        goals,
      });
    }
  }
  scorers.sort((a, b) => b.goals - a.goals);

  const substitutions: MatchSubstitution[] = result.substitutions.map((sub) => ({
    team: sub.team === "A" ? "home" : "away",
    playerOutId:   sub.playerOutRosterId,
    playerOutName: sub.playerOutName,
    playerInId:    sub.playerInRosterId,
    playerInName:  sub.playerInName,
    matchMinute:   sub.matchMinute,
  }));

  const injuries: import("@/types/dayLogTypes").MatchInjury[] = result.injuries.map((inj) => ({
    team:        inj.team === "A" ? "home" : "away",
    playerId:    inj.playerRosterId,
    playerName:  inj.playerName,
    severity:    inj.severity,
    matchMinute: inj.matchMinute,
    energy:      inj.energy,
  }));

  // Goals with minute and shot position (season awards): engine ids → roster ids, A = home.
  const goals: MatchGoal[] = result.goals.flatMap((g) => {
    const playerId = engineIdToRosterId.get(g.scorerId);
    if (!playerId) return [];
    const assistId = g.assistId != null ? engineIdToRosterId.get(g.assistId) : undefined;
    return [{
      playerId,
      team: g.team === "A" ? "home" as const : "away" as const,
      minute: g.minute + 1,
      header: g.header,
      ...(g.setPiece ? { setPiece: g.setPiece } : {}),
      ...goalGeometry(g),
      ...(assistId ? { assistId } : {}),
    }];
  });

  const cards: MatchCard[] = result.cards.map((c) => ({
    team:         c.team === "A" ? "home" : "away",
    playerId:     c.playerRosterId,
    playerName:   c.playerName,
    card:         c.card,
    secondYellow: c.secondYellow,
    matchMinute:  c.matchMinute,
  }));

  return { result, playerStats, playerRatings, playerEnergy, playerNames, playerTeams, scorers, substitutions, injuries, goals, cards };
}

/**
 * A full-engine match as a recording (no post-match): the human manager's national-team game when he does not watch it
 * live (`.claude/rules/game/national-teams.md` → 41b); `applyNationalMatch` does the post-match.
 */
export function simulateRecording(fixture: Fixture, homeSquad: Squad, awaySquad: Squad, sim: EngineMatchSim): {
  recording: PlayedMatchRecording; playerNames: Record<string, string>; playerTeams: Record<string, "home" | "away">; scorers: Scorer[];
} {
  const e = engineMatch(fixture, homeSquad, awaySquad, sim);
  const r = e.result;
  return {
    recording: {
      fixtureId: fixture.id,
      score: { home: r.score.A, away: r.score.B },
      teamStats: { home: toMatchTeamStats(r.teamStats.A), away: toMatchTeamStats(r.teamStats.B) },
      playerStats: e.playerStats,
      playerRatings: e.playerRatings,
      playerEnergy: e.playerEnergy,
      substitutions: e.substitutions,
      injuries: e.injuries,
      cards: e.cards,
      goals: e.goals,
      durationMs: r.durationMs,
      ...(r.decider
        ? { decider: {
            extraTime: { home: r.decider.extraTime.A, away: r.decider.extraTime.B },
            ...(r.decider.penalties ? { penalties: { home: r.decider.penalties.A, away: r.decider.penalties.B } } : {}),
          } }
        : {}),
    },
    playerNames: e.playerNames,
    playerTeams: e.playerTeams,
    scorers: e.scorers,
  };
}

export function buildMatchEvent(
  fixture: Fixture,
  homeSquad: Squad,
  awaySquad: Squad,
  sim: EngineMatchSim,
  rng: Rng = Math.random,
): MatchSimResult {
  const { result, playerStats, playerRatings, playerEnergy, playerNames, playerTeams, scorers, substitutions, injuries, goals, cards } =
    engineMatch(fixture, homeSquad, awaySquad, sim);
  const { updatedHome: devHome, updatedAway: devAway, homeDevChanges, awayDevChanges, injuriesApplied, healedPlayerIds, suspensionsApplied, suspensionsServed, mvp } =
    finalizeSquadsAfterMatch(
      homeSquad, awaySquad, playerStats, playerRatings, playerEnergy,
      substitutions, totalMatchMinutes(result.decider),
      isCupSlug(fixture.competition), isContinentalSlug(fixture.competition),
      fixture.date, injuries, rng, false, cards,
      {
        ...playedRoles(sim.homeLineup, slotRoles(sim.homeFormation), substitutions),
        ...playedRoles(sim.awayLineup, slotRoles(sim.awayFormation), substitutions),
      },
    );

  const event: MatchEvent = {
    kind: "match",
    fixtureId: fixture.id,
    competition: fixture.competition,
    round: fixture.round,
    home: fixture.home,
    away: fixture.away,
    score: { home: result.score.A, away: result.score.B },
    teamStats: {
      home: toMatchTeamStats(result.teamStats.A),
      away: toMatchTeamStats(result.teamStats.B),
    },
    playerStats,
    playerRatings,
    playerNames,
    playerTeams,
    scorers,
    substitutions,
    injuries,
    ...(cards.length > 0 ? { cards } : {}),
    goals,
    developmentChanges: [...homeDevChanges, ...awayDevChanges],
    durationMs: result.durationMs,
    ...(result.decider
      ? {
          decider: {
            extraTime: { home: result.decider.extraTime.A, away: result.decider.extraTime.B },
            ...(result.decider.penalties
              ? { penalties: { home: result.decider.penalties.A, away: result.decider.penalties.B } }
              : {}),
          },
        }
      : {}),
    // Referee errors and VAR checks (`var.md`): only with a referee who can err.
    ...(typeof sim.referee?.quality === "number" ? { var: matchVarStats(result.teamStats.A, result.teamStats.B) } : {}),
    ...(mvp ? { mvp } : {}),
  };

  const withPitch = withRefereeLog(sim.pitchCondition !== undefined ? { ...event, pitchCondition: sim.pitchCondition } : event, sim.referee);
  return { event: withWeatherLog(withPitch, sim.weather), updatedHome: devHome, updatedAway: devAway, injuriesApplied, healedPlayerIds, suspensionsApplied, suspensionsServed };
}

/** Drops per-player detail from a match event (quickSim leagues) — scorers and team stats stay. */
function compactMatchEvent(event: MatchEvent): MatchEvent {
  return {
    ...event,
    playerStats: {},
    playerRatings: {},
    playerNames: {
      ...Object.fromEntries(event.scorers.map((s) => [s.playerId, s.playerName])),
      ...(event.mvp && event.playerNames[event.mvp] ? { [event.mvp]: event.playerNames[event.mvp]! } : {}),
    },
    playerTeams: {
      ...Object.fromEntries(event.scorers.map((s) => [s.playerId, s.team])),
      ...(event.mvp && event.playerTeams[event.mvp] ? { [event.mvp]: event.playerTeams[event.mvp]! } : {}),
    },
    developmentChanges: [],
    compact: true,
  };
}

/** Resolve a fixture with quickSim; squads still get seasonLog/energy/development updates. */
export function buildQuickMatchEvent(
  fixture: Fixture,
  homeSquad: Squad,
  awaySquad: Squad,
  sim: {
    homeLineup: string[];
    awayLineup: string[];
    /** When given, each lineup slot plays its formation slot role (as in the engine). */
    homeFormation?: Formation;
    awayFormation?: Formation;
    /** Condition 0..100 of the pitch (`matchPitchCondition`); absent = 90. */
    pitchCondition?: number;
    /** Grass of the pitch (`matchPitch`); absent = natural. */
    turf?: TurfType;
    /** Referee of the day's appointments (`referees.md`): his rigor plays, his name goes to the log. */
    referee?: EngineReferee;
    /** Weather of the match (`matchWeatherOf`): the effective one plays, the drawn one goes to the log. */
    weather?: WeatherOfMatch;
  },
  rng: Rng = Math.random,
): MatchSimResult {
  const { recording } = quickSimMatch(
    {
      fixtureId: fixture.id,
      home: homeSquad,
      away: awaySquad,
      homeLineup: sim.homeLineup,
      awayLineup: sim.awayLineup,
      homeRoles: sim.homeFormation ? slotRoles(sim.homeFormation) : undefined,
      awayRoles: sim.awayFormation ? slotRoles(sim.awayFormation) : undefined,
      homeFormationId: sim.homeFormation?.id,
      awayFormationId: sim.awayFormation?.id,
      knockout: fixture.knockout === true,
      neutral: fixture.neutral === true,
      aggregate: fixture.aggregate,
      ...(sim.pitchCondition !== undefined ? { pitchCondition: sim.pitchCondition } : {}),
      ...(sim.turf ? { turf: sim.turf } : {}),
      ...(sim.weather ? { weather: sim.weather.effective } : {}),
      ...(sim.referee ? { refereeStrictness: sim.referee.strictness } : {}),
      ...(typeof sim.referee?.quality === "number" ? { refereeQuality: sim.referee.quality, refereeVar: sim.referee.var === true } : {}),
      ...(homeSquad.managerAttributes ? { homeManagerDiscipline: homeSquad.managerAttributes.discipline } : {}),
      ...(awaySquad.managerAttributes ? { awayManagerDiscipline: awaySquad.managerAttributes.discipline } : {}),
    },
    rng,
  );
  // quickSim never benches an injured player (see `finalizeSquadsAfterMatch`'s
  // `fullMinutesForInjured` doc comment) — skip the synthetic sub-out the engine path needs.
  const r = buildMatchEventFromRecording(fixture, homeSquad, awaySquad, recording, rng, true);
  const event = compactMatchEvent(r.event);
  return { ...r, event: withWeatherLog(withRefereeLog(sim.pitchCondition !== undefined ? { ...event, pitchCondition: sim.pitchCondition } : event, sim.referee), sim.weather) };
}

/** The weather of the match goes to the day log (`weather.md`). */
export function withWeatherLog(event: MatchEvent, weather: WeatherOfMatch | undefined): MatchEvent {
  if (!weather) return event;
  const differs = weather.weather !== weather.effective;
  return {
    ...event,
    weather: weather.weather,
    ...(differs ? { weatherEffective: weather.effective } : {}),
    ...(differs && weather.covered ? { weatherCovered: true as const } : {}),
  };
}

/** The referee's name goes to the day log (never his rigor). */
export function withRefereeLog(event: MatchEvent, referee: EngineReferee | undefined): MatchEvent {
  return referee ? { ...event, referee: { id: referee.id, name: referee.name, country: referee.country } } : event;
}
