import { renewalPending } from "@/Domain/managers/managerContract";
import { saveService as defaultSaveService, type SaveService } from "@/backend/SaveService";
import { withSaveLock } from "@/backend/saveLock";
import { requireSeat } from "@/backend/auth/middleware";
import { getPyramids, payloadForSeat, runBufferedDay, type SeatDayOutcome } from "@/backend/advanceDay";
import { pyramidByLeague, pyramidLeagueSlugs } from "@/Domain/season/countryRollover";
import { playerCupSlug, playerSupercupSlug } from "@/backend/cupWorld";
import { playerEstadualSlug } from "@/backend/estaduaisWorld";
import { playerContinentalSlug } from "@/backend/continentalWorld";
import { playerIntercontinentalSlug } from "@/backend/intercontinentalWorld";
import type { ClubMove } from "@/types/pyramidTypes";
import { addDays } from "@/Domain/dates";
import { isGroupWorld } from "@/Domain/groupAdvance/groupAdvance";
import { nationalFixtureDates, nextNationalFixtureDate } from "@/backend/nationalCoachWorld";

/**
 * Fast-forward ("Avançar até o próximo jogo"): advance the save day by day until the player's next
 * match day (stopping on it, without simulating it), at most `maxDays` days per request. Every day is the exact unit of work of
 * `POST /api/advance-day` (`runBufferedDay`: own BufferingSaveDAL + flush); the date never jumps.
 * The frontend repeats the call until `done`.
 */

const ADVANCE_UNTIL_DEFAULT_DAYS = 7;
const ADVANCE_UNTIL_MAX_DAYS = 14;
/** No player match inside this horizon → error (a broken calendar, not an off-season). */
const ADVANCE_TARGET_HORIZON_DAYS = 400;


export interface AdvanceTarget {
  /**
   * `currentDate` to stop at: advancing stops once `currentDate >= target`. It is the player's
   * match day itself: the eve has been simulated, the match has NOT, and the next thing the
   * player gets is the normal match-day flow (match preview).
   */
  target: string;
  /** The player's next match day, or null while waiting for the country's season rollover. */
  matchDate: string | null;
}

/**
 * Pure. `playerFixtureDates`: dates of the player's UNPLAYED fixtures in its current league
 * (any order). `rolloverDay`: the day whose advance rolls the player's country over, when the
 * player's calendar is exhausted but the rollover has not happened yet (the new calendar does
 * not exist, so the target is the day after it and gets recomputed from the new calendar).
 */
export function computeAdvanceTarget(
  currentDate: string,
  playerFixtureDates: string[],
  rolloverDay: string | null = null,
): AdvanceTarget {
  const horizon = addDays(currentDate, ADVANCE_TARGET_HORIZON_DAYS);
  const next = playerFixtureDates
    .filter((d) => d >= currentDate && d <= horizon)
    .sort()[0];
  if (next) return { target: next, matchDate: next };
  if (rolloverDay && rolloverDay >= currentDate && rolloverDay <= horizon) {
    return { target: addDays(rolloverDay, 1), matchDate: null };
  }
  throw new Error(`no player match within ${ADVANCE_TARGET_HORIZON_DAYS} days of ${currentDate}`);
}

interface SeasonEvent {
  /** The day whose advance rolled the player's country over. */
  date: string;
  archiveYear?: number;
  moves: ClubMove[];
  playerMove: ClubMove | null;
  playerChampionOf: string | null;
  playerLeague?: string;
  playerClubId?: string;
  playerClubName?: string;
}

export interface AdvancePosition extends AdvanceTarget { currentDate: string }

export interface AdvanceBatchDeps {
  /** Read `currentDate` and recompute the target (league and calendar change at a rollover). */
  readPosition(): Promise<AdvancePosition>;
  /** Advance one day (flushed on success). */
  runDay(): Promise<SeatDayOutcome>;
  /** Held around each position check + day, so no other day-advance slips in between. */
  withLock<T>(fn: () => Promise<T>): Promise<T>;
}

export interface AdvanceBatchResult {
  newDate: string | null;
  daysAdvanced: number;
  target: string | null;
  matchDate: string | null;
  done: boolean;
  seasonEvents: SeasonEvent[];
  /** The manager was sacked on the last simulated day (he is now without a club). */
  sacked?: boolean;
  /** Job offers arrived on the last simulated day (`.claude/rules/game/jobs.md`): the batch stops there. */
  jobOffers?: boolean;
  /** The board made a renewal offer: the manager answers it before advancing (4.41.4). */
  renewalOffer?: boolean;
  /** A press conference invite arrived on the last simulated day (`.claude/rules/game/press.md`): the batch stops there. */
  pressInvite?: boolean;
  /** An offer for one of the manager's players arrived on the last simulated day: the batch stops there. */
  playerBids?: boolean;
  error?: { status: number; message: string };
}

function seasonEventOf(date: string, payload: Record<string, unknown>): SeasonEvent | null {
  if (payload.seasonEnded !== true) return null;
  return {
    date,
    archiveYear: typeof payload.archiveYear === "number" ? payload.archiveYear : undefined,
    moves: (payload.moves as ClubMove[] | undefined) ?? [],
    playerMove: (payload.playerMove as ClubMove | null | undefined) ?? null,
    playerChampionOf: (payload.playerChampionOf as string | null | undefined) ?? null,
    playerLeague: payload.playerLeague as string | undefined,
    playerClubId: payload.playerClubId as string | undefined,
    playerClubName: payload.playerClubName as string | undefined,
  };
}

/** The batching loop. Stops at the target, at `maxDays`, or on the first error. */
export async function runAdvanceBatch(maxDays: number, deps: AdvanceBatchDeps): Promise<AdvanceBatchResult> {
  const result: AdvanceBatchResult = {
    newDate: null, daysAdvanced: 0, target: null, matchDate: null, done: false, seasonEvents: [],
  };
  for (;;) {
    const step = await deps.withLock(async () => {
      let pos: AdvancePosition;
      try {
        pos = await deps.readPosition();
      } catch (err) {
        return { kind: "error" as const, status: 400, message: err instanceof Error ? err.message : String(err) };
      }
      result.newDate = pos.currentDate;
      result.target = pos.target;
      result.matchDate = pos.matchDate;
      if (pos.currentDate >= pos.target) return { kind: "done" as const };
      if (result.daysAdvanced >= maxDays) return { kind: "limit" as const };
      // Invariant: the day function only ever runs strictly before the target, so the player's
      // match day (the target) is never simulated here.
      if (!(pos.currentDate < pos.target)) {
        return { kind: "error" as const, status: 500, message: `refusing to simulate ${pos.currentDate} (target ${pos.target})` };
      }
      const outcome = await deps.runDay();
      if (!outcome.ok) return { kind: "error" as const, status: outcome.status, message: outcome.error };
      return { kind: "day" as const, date: pos.currentDate, payload: outcome.payload };
    });

    if (step.kind === "done") { result.done = true; return result; }
    if (step.kind === "limit") return result;
    if (step.kind === "error") { result.error = { status: step.status, message: step.message }; return result; }
    result.daysAdvanced++;
    if (typeof step.payload.newDate === "string") result.newDate = step.payload.newDate;
    const ev = seasonEventOf(step.date, step.payload);
    if (ev) result.seasonEvents.push(ev);
    // Sacked (`.claude/rules/game/board-fans.md`): the manager lost his club, the batch stops.
    if (step.payload.sacked === true) { result.sacked = true; result.done = true; return result; }
    if (typeof step.payload.jobOffers === "number" && step.payload.jobOffers > 0) {
      result.jobOffers = true; result.done = true; return result;
    }
    if (step.payload.renewalOffer === true) { result.renewalOffer = true; result.done = true; return result; }
    if (step.payload.pressInvite === true) { result.pressInvite = true; result.done = true; return result; }
    if (step.payload.playerBids === true) { result.playerBids = true; result.done = true; return result; }
  }
}

/**
 * Earliest date, across the given competitions (league and/or national cup), of an unplayed
 * fixture involving `clubId`. Reads each competition's date-index + only the round files that
 * could beat the best date found so far.
 */
export async function nextPlayerFixtureDate(
  service: SaveService, saveId: string, competitions: string[], clubId: string, fromDate: string,
): Promise<string | null> {
  let best: string | null = null;
  for (const slug of competitions) {
    const index = (await service.getDateIndex(saveId, slug)) ?? {};
    const dates = Object.keys(index).filter((d) => d >= fromDate).sort();
    const rounds = new Map<number, Awaited<ReturnType<SaveService["getRound"]>>>();
    outer: for (const date of dates) {
      if (best && date >= best) break;
      for (const r of index[date] ?? []) {
        if (!rounds.has(r)) rounds.set(r, await service.getRound(saveId, slug, r));
        const hit = rounds.get(r)?.fixtures.some(
          (f) => f.date === date && !f.played && (f.home === clubId || f.away === clubId),
        );
        if (hit) { best = date; break outer; }
      }
    }
  }
  return best;
}

/** The competitions where the seat's club plays (league, national cup, continental). */
/** The club's next unplayed official game (league, cup, continental) on or after `from`. */
export async function nextClubOfficialDate(
  service: SaveService, saveId: string, leagueSlug: string, clubId: string, from: string,
): Promise<string | null> {
  return nextPlayerFixtureDate(service, saveId, await seatCompetitions(service, saveId, leagueSlug, clubId), clubId, from);
}

async function seatCompetitions(service: SaveService, saveId: string, leagueSlug: string, clubId: string): Promise<string[]> {
  const cup = await playerCupSlug(leagueSlug);
  const continental = await playerContinentalSlug(service, saveId, clubId);
  const icc = await playerIntercontinentalSlug(service, saveId, clubId);
  const supercup = await playerSupercupSlug(service, saveId, clubId);
  const estadual = await playerEstadualSlug(service, saveId, clubId);
  return [leagueSlug, cup, supercup, estadual, continental, icc].filter((s): s is string => s !== null);
}

/** Every unplayed game date of the club in `competitions` on or after `from` (and on or before `until`), ascending, repeats kept. */
async function playerFixtureDates(
  service: SaveService, saveId: string, competitions: string[], clubId: string, from: string, until: string | null,
): Promise<string[]> {
  const out: string[] = [];
  for (const slug of competitions) {
    const index = (await service.getDateIndex(saveId, slug)) ?? {};
    const rounds = new Map<number, Awaited<ReturnType<SaveService["getRound"]>>>();
    for (const date of Object.keys(index).filter((d) => d >= from && (!until || d <= until)).sort()) {
      for (const r of index[date] ?? []) {
        if (!rounds.has(r)) rounds.set(r, await service.getRound(saveId, slug, r));
        const hits = rounds.get(r)?.fixtures.filter(
          (f) => f.date === date && !f.played && (f.home === clubId || f.away === clubId),
        ) ?? [];
        for (let i = 0; i < hits.length; i++) out.push(date);
      }
    }
  }
  return out.sort();
}

/**
 * The seat's unplayed official games (club and national team) on or after `from` (and up to `until`), ascending dates:
 * the group advance's `matchDates`. Unemployed: only his national team's (the executor never asks for an unemployed
 * seat: he does not stop the world for games, `loadGroupSeats`). A read failure throws (never "no game").
 */
export async function seatMatchDates(
  service: SaveService, saveId: string, seatId: string, from: string, until: string | null = null,
): Promise<string[]> {
  const meta = await service.getSeatMeta(saveId, seatId);
  if (!meta) return [];
  const dates: string[] = [];
  // A read failure propagates: it must never read as "no game" (the group advance would run over his game).
  dates.push(...(await nationalFixtureDates(service, saveId, seatId, from)).filter((d) => !until || d <= until));
  if (!meta.unemployed && meta.clubId) {
    const competitions = await seatCompetitions(service, saveId, meta.leagueSlug, meta.clubId);
    dates.push(...(await playerFixtureDates(service, saveId, competitions, meta.clubId, from, until)));
  }
  return [...new Set(dates)].sort();
}

/**
 * The seat's next unplayed official game (club league/cup/continental, or his national team's) on or after `from`;
 * null when there is none. Unemployed: only his national team's.
 */
export async function seatNextMatchDate(
  service: SaveService, saveId: string, seatId: string, from: string,
): Promise<string | null> {
  const meta = await service.getSeatMeta(saveId, seatId);
  if (!meta) return null;
  const national = await nextNationalFixtureDate(service, saveId, seatId, from);
  if (meta.unemployed || !meta.clubId) return national;
  const competitions = await seatCompetitions(service, saveId, meta.leagueSlug, meta.clubId);
  const club = await nextPlayerFixtureDate(service, saveId, competitions, meta.clubId, from);
  return [club, national].filter((d): d is string => !!d).sort()[0] ?? null;
}

async function seatMatchDateOrThrow(
  service: SaveService, saveId: string, seatId: string, leagueSlug: string, clubId: string, from: string,
): Promise<string | null> {
  const competitions = await seatCompetitions(service, saveId, leagueSlug, clubId);
  const clubMatch = await nextPlayerFixtureDate(service, saveId, competitions, clubId, from);
  const nationalMatch = await nextNationalFixtureDate(service, saveId, seatId, from);
  return [clubMatch, nationalMatch].filter((d): d is string => !!d).sort()[0] ?? null;
}

/** Real position reader: the seat's league/club and the world's date (the seat's meta), re-read every call. */
export async function readAdvancePosition(
  saveId: string, seatId: string, service: SaveService = defaultSaveService,
): Promise<AdvancePosition> {
  const meta = await service.getSeatMeta(saveId, seatId);
  if (!meta) throw new Error("save not found");
  if (!meta.currentDate) throw new Error("save has no currentDate");
  const currentDate = meta.currentDate;
  // Unemployed (`.claude/rules/game/jobs.md`): no matches to stop at — advance until the day after
  // the next batch of offers is drawn.
  if (meta.unemployed) {
    const target = addDays(meta.unemployed.nextOfferDate, 1);
    return { currentDate, target: target > currentDate ? target : addDays(currentDate, 1), matchDate: null };
  }
  // His national team's games stop the fast-forward too (Etapa 41b).
  const matchDate = await seatMatchDateOrThrow(service, saveId, seatId, meta.leagueSlug, meta.clubId, currentDate);

  let rolloverDay: string | null = null;
  if (!matchDate) {
    // Calendar exhausted: the country rolls the day its last league ends (a league outside any
    // pyramid rolls alone, the day of its own end).
    const pyramid = pyramidByLeague(await getPyramids()).get(meta.leagueSlug);
    const slugs = new Set(pyramid ? pyramidLeagueSlugs(pyramid) : [meta.leagueSlug]);
    const ends = (meta.activeLeagues ?? []).filter((l) => slugs.has(l.leagueSlug)).map((l) => l.end).sort();
    rolloverDay = ends[ends.length - 1] ?? null;
  }
  return { currentDate, ...computeAdvanceTarget(currentDate, matchDate ? [matchDate] : [], rolloverDay) };
}

export const advanceUntilRoutes = {
  "/api/saves/:saveId/advance-until": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "POST") {
      return Response.json({ error: "method not allowed" }, { status: 405 });
    }
    const saveId = req.params.saveId!;
    const auth = requireSeat(req, saveId);
    if (auth instanceof Response) return auth;
    const worldMeta = await defaultSaveService.getMeta(saveId);
    if (worldMeta?.world?.phase === "lobby") {
      return Response.json({ error: "lobby" }, { status: 409 });
    }
    if (worldMeta && isGroupWorld(worldMeta)) return Response.json({ error: "groupAdvance" }, { status: 409 });
    // Fast-forward moves every seat's days: with more than one seat it waits for the group advance (part 3,
    // `.claude/rules/game/multiplayer.md`). A single day still advances.
    if ((worldMeta?.seats.length ?? 0) > 1) {
      return Response.json({ error: "multiSeat" }, { status: 409 });
    }
    if (renewalPending((await defaultSaveService.getSeat(saveId, auth.seatId))?.managerRenewal, worldMeta?.currentDate)) {
      return Response.json({ error: "renewalPending" }, { status: 409 });
    }

    let maxDays = ADVANCE_UNTIL_DEFAULT_DAYS;
    const raw = await req.text();
    if (raw) {
      let body: { maxDays?: unknown };
      try {
        body = JSON.parse(raw) as { maxDays?: unknown };
      } catch {
        return Response.json({ error: "invalid JSON body" }, { status: 400 });
      }
      if (body.maxDays !== undefined) {
        if (typeof body.maxDays !== "number" || !Number.isInteger(body.maxDays) || body.maxDays < 1) {
          return Response.json({ error: "maxDays must be a positive integer" }, { status: 400 });
        }
        maxDays = Math.min(body.maxDays, ADVANCE_UNTIL_MAX_DAYS);
      }
    }

    // The lock is taken PER DAY (around the position check + the day), not for the whole batch:
    // a batch can take ~20 s, and the frontend asks for one day per request (its Cancel stops after the day) and a plain advance-day must not wait
    // for all of it. Checking the target inside the same lock keeps a concurrent advance-day from
    // pushing the save onto the player's match day between the check and the day.
    const result = await runAdvanceBatch(maxDays, {
      readPosition: () => readAdvancePosition(saveId, auth.seatId),
      runDay: async () => {
        const o = await runBufferedDay(saveId);
        return o.ok ? { ok: true as const, payload: payloadForSeat(o, auth.seatId) } : o;
      },
      withLock: (fn) => withSaveLock(saveId, fn),
    });
    const { error, ...body } = result;
    if (error) return Response.json({ ...body, error: error.message }, { status: error.status });
    return Response.json(body);
  },
};
