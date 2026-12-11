import type { SeasonSummary } from "@/types/seasonSummaryTypes";
import type { BetsState } from "@/types/betTypes";
import type { CasinoState } from "@/types/casinoTypes";
import { emptyBets } from "@/Domain/bets/bets";
import { isYouthCompSlug } from "@/Domain/youthComps/youthCompIds";
import { initClubMorale } from "@/Domain/morale/morale";
import { fileURLToPath } from "node:url";
import { randomUUID } from "crypto";
import { readdir } from "fs/promises";
import { FileSystemDAL } from "@/backend/dal/FileSystemDAL";
import type { NewsItem } from "@/types/newsTypes";
import type { ISaveDAL, SquadFile } from "@/backend/dal/ISaveDAL";
import { buildSeasonCalendar } from "@/Domain/season/buildSeasonCalendar";
import { countryBlockedDays } from "@/Domain/national/fifaCalendar";
import { LEAGUE_SCHEDULE_CONFIGS } from "@/Domain/season/leagueScheduleConfig";
import { careerStartFor } from "@/Domain/season/careerStart";
import { DEFAULT_TACTICAL_STYLE } from "@/types/tacticsTypes";
import type { TacticalStyle, TacticsSave } from "@/types/tacticsTypes";
import type { SeasonArchive, LeagueDateIndex, LeagueSeasonMeta, RoundFixtures, LeagueSeasonState, Fixture } from "@/types/calendarTypes";
import { generatePool, hasCheapStaff, topUpCheapStaff, topUpMissingRoles, type StaffPool } from "@/Domain/staff/staffPool";
import { STAFF_ROLES } from "@/Domain/staff/staffTypes";
import type { RefereePool, RefereeSeasonArchive, RefereeState } from "@/types/refereeTypes";
import type { NationalCompetition, NationalState } from "@/types/nationalTypes";
import type { FreeAgent, RetiredPlayer, Squad, StandingRow } from "@/types/playerTypes";
import type { SeatOffer } from "@/types/seatOfferTypes";
import type { SeatSeasonRow } from "@/types/standingsTypes";
import type { SeatResult } from "@/types/rivalsTypes";
import type { AchievementsState } from "@/types/achievementTypes";
import { normalizeAchievements } from "@/Domain/achievements/progress";
import { emptyScoutingState, type ScoutingState } from "@/types/scoutingTypes";
import type { CountryWeight, ManagerRecord } from "@/types/managerTypes";
import type { ClubHistory } from "@/types/clubHistoryTypes";
import { emptySeasonLog } from "@/types/playerTypes";
import type { StoredTransferRecord } from "@/types/transferTypes";
import type { MarketState, SeatMarketState, WorldMarketState } from "@/types/transferMarketTypes";
import { joinMarket, splitMarket } from "@/Domain/market/seatMarket";
import { DEFAULT_MIN_ENERGY_TO_TRAIN, DEFAULT_TRAINING_INTENSITY } from "@/types/developmentTypes";
import type { DayTransfer, StoredDayEvent, StoredDayLog, DayLog, TransferEvent } from "@/types/dayLogTypes";
import type { InboxMessage } from "@/types/inboxTypes";
import { inboxAllowed } from "@/Domain/inbox/inboxTopics";
import type { LedgerEntry } from "@/Domain/finance/ledger";
import type { AwardsYear, SeasonGoals } from "@/types/awardTypes";
import { clubAnnualRevenue, clubWageFactor, squadCurveBill } from "@/Domain/finance/wages";
import { initialStaff } from "@/Domain/staff/staff";
import { initialFamiliarity } from "@/Domain/familiarity/familiarity";
import { buildInitialManagers } from "@/Domain/managers/managers";
import { defaultSeasonEnd, withContracts } from "@/Domain/contracts/contracts";
import { buildSquadIndex, type SquadIndex } from "@/backend/squadIndex";
import { getSaveDataVersion } from "@/backend/dal/saveDataVersion";
import { logError } from "@/Logger";
import { GAME_VERSION } from "@/Domain/saveVersion";

const DATA_DIR = fileURLToPath(new URL("../Data", import.meta.url));

// ── SaveMeta: the light metadata stored in {saveId}.json ────────────────────

export interface SaveDatabase {
  id:        string;   // e.g. "official-2024"
  name:      string;   // e.g. "Official 2026/27"
  version:   string;
  startDate: string;   // ISO display date
}

export type { SaveManager } from "@/types/seatTypes";
import type { SaveManager, SeatContext, SeatState } from "@/types/seatTypes";
import type { WorldState } from "@/types/multiplayerTypes";
import { metaForSeat } from "@/Domain/seats/seats";
import type { LiveRecordingFile, PendingDay } from "@/types/groupAdvanceTypes";
import { trimPendingSummary } from "@/Domain/groupAdvance/groupAdvance";
import { fillSquadMentalInPlace } from "@/Domain/mental/mental";

/**
 * The world meta stored in `{saveId}.json` (`.claude/rules/game/multiplayer.md`): the date, the leagues and
 * everything shared by the seats. What belonged to the player lives in `seats/{seatId}/seat.json`.
 */
export interface SaveMeta {
  id:         string;
  name:       string;
  createdAt:  string;
  updatedAt:  string;
  /** Game version that created the save (`GAME_VERSION`). See `@/Domain/saveVersion`. */
  gameVersion?: string;
  /** Database picked at new-game time. */
  database?: SaveDatabase;
  /** "solo": one seat; "multi": a world of friends (seats added later). */
  mode:  "solo" | "multi";
  /** Seat ids, in creation order. */
  seats: string[];
  /** Current in-game date "YYYY-MM-DD". */
  currentDate?: string;
  /** State for all active leagues in this save. */
  activeLeagues?: LeagueSeasonState[];
  /** World year whose free-agent retirement draw already ran. */
  freeAgentsRetiredYear?: number;
  /** Day logs up to this date are slimmed (`slimDayLog`, past `DAY_LOG_KEEP_FULL_DAYS`): the next day continues after it. */
  dayLogsCompactedTo?: string;
  /** Day logs up to this date are pruned to the human clubs' games (`pruneDayLog`, past `DAY_LOG_KEEP_DAYS`). */
  dayLogsPrunedTo?: string;
  /** The world's start (start kit + safety nets, `/presimulate`) already ran: once per world. */
  presimulated?: true;
  /** Cup/continental titles won but not yet written to a history row: squadId -> titles. */
  pendingTitles?: Record<string, string[]>;
  /** Manager-ranking country weights, computed once per country per season. */
  managerWeights?: Record<string, CountryWeight>;
  /** AI clubs without a manager (interim in charge) and the day they hire. */
  managerVacancies?: Record<string, { since: string; hireOn: string }>;
  /** Friendlies between two managers of the world (9.5, `src/Domain/friendlies/seatFriendly.ts`). */
  seatFriendlies?: import("@/Domain/friendlies/seatFriendly").SeatFriendly[];
  /** The world of friends (`mode: "multi"`, multiplayer part 2): phase, invite code, deadline. Absent in a solo save. */
  world?: WorldState;
}

/** The world meta merged with one seat (`metaForSeat`): the shape the meta had before seats, plus `seatId`. */
export type SeatMeta = SaveMeta & SeatState & { seatId: string };

// ── SaveService ──────────────────────────────────────────────────────────────

export class SaveService {
  constructor(private readonly dal: ISaveDAL = new FileSystemDAL()) {}

  /**
   * Squad index per save, stamped with the save's data version. On FileSystemDAL
   * every write bumps the version, so writes from other instances (a day flush)
   * rebuild it; this instance's own membership-preserving writes re-stamp it
   * (see `saveSquad`), membership changes drop it.
   */
  private readonly squadIndexCache = new Map<string, { version: number; index: SquadIndex }>();
  /** In-flight index builds, shared by concurrent `getSquadIndex` callers at the same version. */
  private readonly squadIndexInFlight = new Map<string, { version: number; promise: Promise<SquadIndex> }>();
  /** Bumped by `dropSquadIndex`, so a build that was listing across a drop is not cached. */
  private readonly squadIndexGen = new Map<string, number>();

  /**
   * Forget the cached (and any in-flight) index of a save after a membership change, so the next
   * `getSquadIndex` re-lists the squad folders. `moveSquad`/`saveSquad` already call it; it is
   * public for callers that change membership in bulk (e.g. the promotion/relegation step of the
   * season rollover) and need a guaranteed fresh index afterwards.
   */
  dropSquadIndex(saveId: string): void {
    this.squadIndexGen.set(saveId, (this.squadIndexGen.get(saveId) ?? 0) + 1);
    this.squadIndexCache.delete(saveId);
    this.squadIndexInFlight.delete(saveId);
  }

  // ── Meta ───────────────────────────────────────────────────────────────────

  listSaves(): Promise<SaveMeta[]> {
    return this.dal.listSaves();
  }

  /** The world meta as stored (no seat merged; a seat's view is `getSeatMeta`). */
  getMeta(saveId: string): Promise<SaveMeta | null> {
    return this.dal.readMeta(saveId);
  }

  /** Patches the world meta (a seat's keys go through `updateSeat`). */
  async updateMeta(saveId: string, patch: Partial<Omit<SaveMeta, "id" | "createdAt">>): Promise<SaveMeta> {
    const meta = await this.dal.readMeta(saveId);
    if (!meta) throw new Error(`Save not found: ${saveId}`);
    const updated: SaveMeta = {
      ...meta,
      ...patch,
      id:        meta.id,
      createdAt: meta.createdAt,
      updatedAt: new Date().toISOString(),
    };
    await this.dal.writeMeta(updated);
    return updated;
  }

  deleteSave(saveId: string): Promise<void> {
    return this.dal.deleteSave(saveId);
  }

  // ── Seats (`.claude/rules/game/multiplayer.md`) ──────────────────────────────

  getSeat(saveId: string, seatId: string): Promise<SeatState | null> {
    return this.dal.readSeat(saveId, seatId);
  }

  /** The world meta merged with the seat; null when the save or the seat does not exist. */
  async getSeatMeta(saveId: string, seatId: string): Promise<SeatMeta | null> {
    const world = await this.dal.readMeta(saveId);
    if (!world || !world.seats?.includes(seatId)) return null;
    const seat = await this.dal.readSeat(saveId, seatId);
    return seat ? metaForSeat(world, seatId, seat) : null;
  }

  async updateSeat(saveId: string, seatId: string, patch: Partial<SeatState>): Promise<SeatState> {
    const seat = await this.dal.readSeat(saveId, seatId);
    if (!seat) throw new Error(`Seat not found: ${saveId}/${seatId}`);
    const updated: SeatState = { ...seat, ...patch };
    await this.dal.writeSeat(saveId, seatId, updated);
    return updated;
  }

  /** Every seat of the world, in creation order (a seat whose file is missing is skipped). */
  async listSeats(saveId: string): Promise<SeatContext[]> {
    const world = await this.dal.readMeta(saveId);
    const out: SeatContext[] = [];
    for (const seatId of world?.seats ?? []) {
      const seat = await this.dal.readSeat(saveId, seatId);
      if (seat) out.push({ seatId, seat });
    }
    return out;
  }

  /** Clubs with a human manager (a seat that is not unemployed). The AI never acts on these. */
  async humanClubIds(saveId: string): Promise<Set<string>> {
    const out = new Set<string>();
    for (const { seat } of await this.listSeats(saveId)) if (seat.clubId && !seat.unemployed) out.add(seat.clubId);
    return out;
  }

  /** The seat managing `clubId`, or null for an AI club. */
  async seatOfClub(saveId: string, clubId: string): Promise<string | null> {
    for (const { seatId, seat } of await this.listSeats(saveId)) {
      if (seat.clubId === clubId && !seat.unemployed) return seatId;
    }
    return null;
  }

  /** Writes a new seat and appends it to the world (`addSeat` builds the rest). */
  async insertSeat(saveId: string, seatId: string, seat: SeatState): Promise<void> {
    const world = await this.dal.readMeta(saveId);
    if (!world) throw new Error(`Save not found: ${saveId}`);
    if (world.seats.includes(seatId)) throw new Error(`Seat already exists: ${seatId}`);
    await this.dal.writeSeat(saveId, seatId, seat);
    await this.dal.writeMeta({ ...world, mode: "multi", seats: [...world.seats, seatId], updatedAt: new Date().toISOString() });
  }

  /** Removes a seat's files and takes it out of the world (`removeSeat` does the rest). */
  async deleteSeat(saveId: string, seatId: string): Promise<void> {
    const world = await this.dal.readMeta(saveId);
    if (!world) throw new Error(`Save not found: ${saveId}`);
    if (!world.seats.includes(seatId)) return;
    // Meta first: a crash in between leaves an orphan folder, never a seat without files.
    await this.dal.writeMeta({ ...world, seats: world.seats.filter((s) => s !== seatId), updatedAt: new Date().toISOString() });
    await this.dal.deleteSeat(saveId, seatId);
  }

  // ── Season ─────────────────────────────────────────────────────────────────

  readSeasonArchive(saveId: string, year: number): Promise<SeasonArchive | null> {
    return this.dal.readSeasonArchive(saveId, year);
  }

  writeSeasonArchive(saveId: string, archive: SeasonArchive): Promise<void> {
    return this.dal.writeSeasonArchive(saveId, archive);
  }

  // ── Tactics (seat) ───────────────────────────────────────────────────────────

  async getTactics(saveId: string, seatId: string): Promise<TacticsSave | null> {
    return this.dal.readSeatTactics(saveId, seatId);
  }

  async saveTactics(saveId: string, tactics: TacticsSave, seatId: string): Promise<void> {
    return this.dal.writeSeatTactics(saveId, seatId, tactics);
  }

  // ── Market: the world's rotation + the seat's lists (`src/Domain/market/seatMarket.ts`) ──────────

  getWorldMarket(saveId: string): Promise<WorldMarketState | null> {
    return this.dal.readMarket(saveId);
  }

  saveWorldMarket(saveId: string, market: WorldMarketState): Promise<void> {
    return this.dal.writeMarket(saveId, market);
  }

  /** The market as the domain reads it: the world's rotation joined with the seat's fields. */
  async getMarket(saveId: string, seatId: string): Promise<MarketState | null> {
    const seat = seatId;
    return joinMarket(await this.dal.readMarket(saveId), await this.dal.readSeatMarket(saveId, seat));
  }

  /** Writes both parts of a joined market. */
  async saveMarket(saveId: string, market: MarketState, seatId: string): Promise<void> {
    const seat = seatId;
    const parts = splitMarket(market);
    await this.dal.writeMarket(saveId, parts.world);
    await this.dal.writeSeatMarket(saveId, seat, parts.seat);
  }

  getSeatMarket(saveId: string, seatId: string): Promise<SeatMarketState | null> {
    return this.dal.readSeatMarket(saveId, seatId);
  }

  saveSeatMarket(saveId: string, seatId: string, market: SeatMarketState): Promise<void> {
    return this.dal.writeSeatMarket(saveId, seatId, market);
  }

  // ── Free agents ────────────────────────────────────────────────────────────

  getFreeAgents(saveId: string): Promise<FreeAgent[]> {
    return this.dal.readFreeAgents(saveId);
  }

  writeFreeAgents(saveId: string, agents: FreeAgent[]): Promise<void> {
    return this.dal.writeFreeAgents(saveId, agents);
  }

  getSeatOffers(saveId: string): Promise<SeatOffer[]> {
    return this.dal.readSeatOffers(saveId);
  }

  writeSeatOffers(saveId: string, offers: SeatOffer[]): Promise<void> {
    return this.dal.writeSeatOffers(saveId, offers);
  }

  getSeatSeasons(saveId: string): Promise<SeatSeasonRow[]> {
    return this.dal.readSeatSeasons(saveId);
  }

  writeSeatSeasons(saveId: string, rows: SeatSeasonRow[]): Promise<void> {
    return this.dal.writeSeatSeasons(saveId, rows);
  }

  getRivalsFeed(saveId: string): Promise<SeatResult[]> {
    return this.dal.readRivalsFeed(saveId);
  }

  writeRivalsFeed(saveId: string, results: SeatResult[]): Promise<void> {
    return this.dal.writeRivalsFeed(saveId, results);
  }

  // ── Coaching-staff pool (`.claude/rules/game/staff.md`) ─────────────────────

  /** The free coaching-staff pool; generated (season = the year of `date`) and written when missing. */
  async getStaffPool(saveId: string, date: string): Promise<StaffPool> {
    const pool = await this.dal.readStaffPool(saveId);
    if (pool) {
      // A pool written before a role existed (the youth coach, 12.1) gets that role's quota once, and one written
      // before the cheap professionals (12.19.2) gets those.
      if (STAFF_ROLES.every((role) => pool.members.some((m) => m.role === role)) && hasCheapStaff(pool)) return pool;
      const { getStaffNameBook: book } = await import("@/backend/staffNameBook");
      const names = await book();
      const topped = topUpCheapStaff(topUpMissingRoles(pool, saveId, date, names), saveId, date, names);
      await this.dal.writeStaffPool(saveId, topped);
      return topped;
    }
    const { getStaffNameBook } = await import("@/backend/staffNameBook");
    const fresh = generatePool(saveId, date.slice(0, 4), date, await getStaffNameBook());
    await this.dal.writeStaffPool(saveId, fresh);
    return fresh;
  }

  writeStaffPool(saveId: string, pool: StaffPool): Promise<void> {
    return this.dal.writeStaffPool(saveId, pool);
  }

  // ── Referees (`.claude/rules/game/referees.md`) ─────────────────────────────

  getRefereePool(saveId: string): Promise<RefereePool | null> {
    return this.dal.readRefereePool(saveId);
  }
  writeRefereePool(saveId: string, pool: RefereePool): Promise<void> {
    return this.dal.writeRefereePool(saveId, pool);
  }
  getRefereeState(saveId: string): Promise<RefereeState | null> {
    return this.dal.readRefereeState(saveId);
  }
  writeRefereeState(saveId: string, state: RefereeState): Promise<void> {
    return this.dal.writeRefereeState(saveId, state);
  }
  getRefereeSeason(saveId: string, key: string): Promise<RefereeSeasonArchive | null> {
    return this.dal.readRefereeSeason(saveId, key);
  }
  writeRefereeSeason(saveId: string, key: string, archive: RefereeSeasonArchive): Promise<void> {
    return this.dal.writeRefereeSeason(saveId, key, archive);
  }
  listRefereeSeasons(saveId: string): Promise<string[]> {
    return this.dal.listRefereeSeasons(saveId);
  }

  // ── National teams (`.claude/rules/game/national-teams.md`) ─────────────────
  getNationalState(saveId: string): Promise<NationalState | null> {
    return this.dal.readNationalState(saveId);
  }
  writeNationalState(saveId: string, state: NationalState): Promise<void> {
    return this.dal.writeNationalState(saveId, state);
  }
  getNationalComp(saveId: string, slug: string): Promise<NationalCompetition | null> {
    return this.dal.readNationalComp(saveId, slug);
  }
  writeNationalComp(saveId: string, comp: NationalCompetition): Promise<void> {
    return this.dal.writeNationalComp(saveId, comp);
  }

  // ── Manager ranking ────────────────────────────────────────────────────────

  getManagers(saveId: string): Promise<ManagerRecord[]> {
    return this.dal.readManagers(saveId);
  }

  writeManagers(saveId: string, managers: ManagerRecord[]): Promise<void> {
    return this.dal.writeManagers(saveId, managers);
  }

  // ── Scouting (`.claude/rules/game/scouting.md`) ─────────────────────────────

  /** The seat's scouting state; an empty one when nothing was ever observed. */
  async getBets(saveId: string, seatId: string): Promise<BetsState> {
    return (await this.dal.readSeatBets(saveId, seatId)) ?? emptyBets();
  }

  writeBets(saveId: string, state: BetsState, seatId: string): Promise<void> {
    return this.dal.writeSeatBets(saveId, seatId, state);
  }

  /** The seat's casino state (`.claude/rules/game/casino.md`); null before the first play. */
  getCasino(saveId: string, seatId: string): Promise<CasinoState | null> {
    return this.dal.readSeatCasino(saveId, seatId);
  }

  writeCasino(saveId: string, state: CasinoState, seatId: string): Promise<void> {
    return this.dal.writeSeatCasino(saveId, seatId, state);
  }

  async getScouting(saveId: string, seatId: string): Promise<ScoutingState> {
    return (await this.dal.readSeatScouting(saveId, seatId)) ?? emptyScoutingState();
  }

  async writeScouting(saveId: string, state: ScoutingState, seatId: string): Promise<void> {
    return this.dal.writeSeatScouting(saveId, seatId, state);
  }

  // ── Achievements (`.claude/rules/game/achievements.md`) ─────────────────────

  // ── Group advance (`.claude/rules/game/multiplayer.md`, part 3) ─────────────
  getLiveRecording(saveId: string, seatId: string): Promise<LiveRecordingFile | null> {
    return this.dal.readSeatLiveRecording(saveId, seatId);
  }

  writeLiveRecording(saveId: string, seatId: string, file: LiveRecordingFile | null): Promise<void> {
    return this.dal.writeSeatLiveRecording(saveId, seatId, file);
  }

  getPendingSummary(saveId: string, seatId: string): Promise<PendingDay[]> {
    return this.dal.readSeatPendingSummary(saveId, seatId);
  }

  /** Appends one day to the seat's pending summary, keeping `max` days (a day with a stop is never dropped). */
  async appendPendingDay(saveId: string, seatId: string, day: PendingDay, max: number): Promise<void> {
    const days = await this.dal.readSeatPendingSummary(saveId, seatId);
    await this.dal.writeSeatPendingSummary(saveId, seatId, trimPendingSummary([...days, day], max));
  }

  getSeasonReports(saveId: string, seatId: string): Promise<SeasonSummary[]> {
    return this.dal.readSeatSeasonReports(saveId, seatId);
  }

  writeSeasonReports(saveId: string, seatId: string, reports: SeasonSummary[]): Promise<void> {
    return this.dal.writeSeatSeasonReports(saveId, seatId, reports);
  }

  clearPendingSummary(saveId: string, seatId: string): Promise<void> {
    return this.dal.writeSeatPendingSummary(saveId, seatId, []);
  }

  /** The seat's achievements; an empty state when the file does not exist. */
  async getAchievements(saveId: string, seatId: string): Promise<AchievementsState> {
    return normalizeAchievements(await this.dal.readSeatAchievements(saveId, seatId));
  }

  async writeAchievements(saveId: string, state: AchievementsState, seatId: string): Promise<void> {
    return this.dal.writeSeatAchievements(saveId, seatId, state);
  }

  // ── Retired players ────────────────────────────────────────────────────────

  getRetired(saveId: string): Promise<RetiredPlayer[]> {
    return this.dal.readRetired(saveId);
  }

  writeRetired(saveId: string, retired: RetiredPlayer[]): Promise<void> {
    return this.dal.writeRetired(saveId, retired);
  }

  getClubHistory(saveId: string, squadId: string): Promise<ClubHistory | null> {
    return this.dal.readClubHistory(saveId, squadId);
  }

  writeClubHistory(saveId: string, history: ClubHistory): Promise<void> {
    return this.dal.writeClubHistory(saveId, history);
  }

  // ── Transfers ──────────────────────────────────────────────────────────────

  getTransfers(saveId: string): Promise<StoredTransferRecord[]> {
    return this.dal.readTransfers(saveId);
  }

  async appendTransfer(saveId: string, record: StoredTransferRecord): Promise<StoredTransferRecord[]> {
    const existing = await this.dal.readTransfers(saveId);
    const updated  = [...existing, record];
    await this.dal.writeTransfers(saveId, updated);
    return updated;
  }

  /** Replace the active transfer log (e.g. clear to `[]` after archiving a season). */
  writeTransfers(saveId: string, transfers: StoredTransferRecord[]): Promise<void> {
    return this.dal.writeTransfers(saveId, transfers);
  }

  readTransfersArchive(saveId: string, year: number): Promise<StoredTransferRecord[] | null> {
    return this.dal.readTransfersArchive(saveId, year);
  }

  writeTransfersArchive(saveId: string, year: number, transfers: StoredTransferRecord[]): Promise<void> {
    return this.dal.writeTransfersArchive(saveId, year, transfers);
  }

  // ── Inbox (seat) ─────────────────────────────────────────────────────────────

  async getInbox(saveId: string, seatId: string): Promise<InboxMessage[]> {
    return this.dal.readSeatInbox(saveId, seatId);
  }

  /**
   * The single write point of a seat's inbox: a message whose topic the seat switched off (`seat.inboxPrefs`,
   * `src/Domain/inbox/inboxTopics.ts`) is dropped; topics that ask for an action are always written. The seat is
   * read through the DAL on every call (the day's `BufferingSaveDAL` caches it), so a preference saved
   * mid-session holds for the next append.
   */
  async appendInbox(saveId: string, message: InboxMessage, seatId: string): Promise<void> {
    const seat = seatId;
    const state = await this.dal.readSeat(saveId, seat);
    if (!inboxAllowed(message, state?.inboxPrefs)) return;
    return this.dal.appendSeatInboxMessage(saveId, seat, message);
  }

  async markInboxRead(saveId: string, ids: string[], seatId: string): Promise<InboxMessage[]> {
    const seat = seatId;
    const set = new Set(ids);
    const current = await this.dal.readSeatInbox(saveId, seat);
    const updated = current.map((m) => (set.has(m.id) ? { ...m, read: true } : m));
    await this.dal.writeSeatInbox(saveId, seat, updated);
    return updated;
  }

  async markAllInboxRead(saveId: string, seatId: string): Promise<InboxMessage[]> {
    const seat = seatId;
    const current = await this.dal.readSeatInbox(saveId, seat);
    const updated = current.map((m) => (m.read ? m : { ...m, read: true }));
    await this.dal.writeSeatInbox(saveId, seat, updated);
    return updated;
  }

  async writeInbox(saveId: string, messages: InboxMessage[], seatId: string): Promise<void> {
    return this.dal.writeSeatInbox(saveId, seatId, messages);
  }

  async clearInbox(saveId: string, seatId: string): Promise<void> {
    return this.dal.writeSeatInbox(saveId, seatId, []);
  }

  // ── Ledger (the seat's club cash extract) ────────────────────────────────────

  async getLedger(saveId: string, season: number, seatId: string): Promise<LedgerEntry[]> {
    return this.dal.readSeatLedger(saveId, seatId, season);
  }

  async listLedgerSeasons(saveId: string, seatId: string): Promise<number[]> {
    return this.dal.listSeatLedgerSeasons(saveId, seatId);
  }

  async appendLedger(saveId: string, season: number, entries: LedgerEntry[], seatId: string): Promise<void> {
    return this.dal.appendSeatLedger(saveId, seatId, season, entries);
  }

  // ── Season awards (`.claude/rules/game/awards.md`) ──────────────────────────

  // ── News (Etapa 42) ──────────────────────────────────────────────────────────

  async getNewsMonth(saveId: string, month: string): Promise<NewsItem[]> {
    return (await this.dal.readNewsMonth(saveId, month)) ?? [];
  }
  listNewsMonths(saveId: string): Promise<string[]> {
    return this.dal.listNewsMonths(saveId);
  }
  /** Appends by month, never repeating an id (a replayed day does not duplicate). */
  async appendNews(saveId: string, items: NewsItem[]): Promise<void> {
    const byMonth = new Map<string, NewsItem[]>();
    for (const n of items) {
      const m = n.date.slice(0, 7);
      byMonth.set(m, [...(byMonth.get(m) ?? []), n]);
    }
    for (const [month, add] of byMonth) {
      const cur = await this.getNewsMonth(saveId, month);
      const ids = new Set(cur.map((n) => n.id));
      const fresh = add.filter((n) => !ids.has(n.id) && !!ids.add(n.id));
      if (fresh.length > 0) await this.dal.writeNewsMonth(saveId, month, [...cur, ...fresh]);
    }
  }
  /** Deletes the months before `keepFrom` (`YYYY-MM`). */
  async pruneNews(saveId: string, keepFrom: string): Promise<void> {
    for (const m of await this.listNewsMonths(saveId)) if (m < keepFrom) await this.dal.deleteNewsMonth(saveId, m);
  }

  getAwardsYear(saveId: string, year: number): Promise<AwardsYear | null> {
    return this.dal.readAwardsYear(saveId, year);
  }
  writeAwardsYear(saveId: string, data: AwardsYear): Promise<void> {
    return this.dal.writeAwardsYear(saveId, data);
  }
  listAwardYears(saveId: string): Promise<number[]> {
    return this.dal.listAwardYears(saveId);
  }
  getSeasonGoals(saveId: string, league: string, year: number): Promise<SeasonGoals | null> {
    return this.dal.readSeasonGoals(saveId, league, year);
  }
  writeSeasonGoals(saveId: string, data: SeasonGoals): Promise<void> {
    return this.dal.writeSeasonGoals(saveId, data);
  }
  deleteSeasonGoals(saveId: string, league: string, year: number): Promise<void> {
    return this.dal.deleteSeasonGoals(saveId, league, year);
  }
  listSeasonGoalFiles(saveId: string): Promise<{ league: string; year: number }[]> {
    return this.dal.listSeasonGoalFiles(saveId);
  }

  // ── Squads ─────────────────────────────────────────────────────────────────

  /**
   * Per-save membership index built from the save's squad files — the folder a
   * squad file lives in is the league it plays in.
   */
  async getSquadIndex(saveId: string): Promise<SquadIndex> {
    const version = getSaveDataVersion(saveId);
    const cached = this.squadIndexCache.get(saveId);
    if (cached && cached.version === version) return cached.index;
    // Concurrent callers at the same version share one listing (e.g. the parallel
    // saveSquad calls of a day). Removed once settled, success or failure.
    const flight = this.squadIndexInFlight.get(saveId);
    if (flight && flight.version === version) return flight.promise;
    const entry = { version, promise: this.buildSquadIndexFor(saveId, version) };
    this.squadIndexInFlight.set(saveId, entry);
    const promise = entry.promise;
    const clear = () => {
      if (this.squadIndexInFlight.get(saveId) === entry) this.squadIndexInFlight.delete(saveId);
    };
    promise.then(clear, clear);
    return promise;
  }

  private async buildSquadIndexFor(saveId: string, version: number): Promise<SquadIndex> {
    const gen = this.squadIndexGen.get(saveId) ?? 0;
    const index = buildSquadIndex(await this.dal.listSquadFiles(saveId));
    const dups = index.duplicates();
    if (dups.length > 0) {
      logError("squadIndex", `save ${saveId}: ${dups.length} squadId(s) stored in more than one file`, dups);
    }
    // Cache only if no write landed and nothing dropped the index while we were listing.
    if (getSaveDataVersion(saveId) === version && (this.squadIndexGen.get(saveId) ?? 0) === gen) {
      this.squadIndexCache.set(saveId, { version, index });
    }
    return index;
  }

  /** Read a squad by league + club param (squadId, file stem or slug). */
  async getSquad(saveId: string, leagueSlug: string, clubParam: string): Promise<Squad | null> {
    const stem = (await this.getSquadIndex(saveId)).resolve(leagueSlug, clubParam);
    return stem ? this.dal.readSquad(saveId, leagueSlug, stem) : null;
  }

  async getSquadById(saveId: string, squadId: string): Promise<Squad | null> {
    const e = (await this.getSquadIndex(saveId)).byId(squadId);
    return e ? this.dal.readSquad(saveId, e.leagueSlug, e.stem) : null;
  }

  /**
   * Write a squad; an existing file is addressed via the index, a new one is stored
   * under `squad.id`. Refuses writes that would put a second copy of a club in the
   * save (the club lives in another league → use `moveSquad`) or overwrite another
   * club's file.
   */
  async saveSquad(saveId: string, leagueSlug: string, clubParam: string, squad: Squad): Promise<void> {
    const index = await this.getSquadIndex(saveId);
    const hit = index.resolveEntry(leagueSlug, clubParam);
    if (hit && hit.squadId !== squad.id) {
      throw new Error(
        `saveSquad: ${leagueSlug}/${clubParam} is squad ${hit.squadId}'s file (${hit.leagueSlug}/${hit.stem}), not ${squad.id}`,
      );
    }
    if (!hit) {
      const home = index.byId(squad.id);
      if (home && home.leagueSlug !== leagueSlug) {
        throw new Error(`saveSquad: squad ${squad.id} lives in ${home.leagueSlug}, not ${leagueSlug} — use moveSquad`);
      }
      const clash = index.resolveEntry(leagueSlug, squad.id);
      if (clash && clash.squadId !== squad.id) {
        throw new Error(`saveSquad: ${leagueSlug}/${squad.id} is squad ${clash.squadId}'s file, not ${squad.id}`);
      }
    }
    const resolved = hit?.stem ?? null;
    const stem = resolved ?? squad.id;
    const before = getSaveDataVersion(saveId);
    await this.dal.writeSquad(saveId, leagueSlug, stem, squad);
    // Overwriting an indexed file with the same identity keeps the index valid:
    // re-stamp it past our own version bump. Anything else (new file, changed
    // id / slug / name / colors) drops it.
    const e = resolved ? index.byId(squad.id) : undefined;
    const unchanged =
      !!e && e.stem === stem && e.leagueSlug === leagueSlug && e.slug === (squad.slug ?? squad.id) &&
      e.name === squad.name && e.colors[0] === squad.colors?.[0] && e.colors[1] === squad.colors?.[1];
    const cached = this.squadIndexCache.get(saveId);
    const after = getSaveDataVersion(saveId);
    if (unchanged && cached?.index === index && cached.version === before && after - before <= 1) {
      cached.version = after;
    } else {
      this.dropSquadIndex(saveId);
    }
  }

  /**
   * Write a squad at the place its club currently lives (league folder + file stem from
   * `index.byId(squad.id)`), ignoring any league the squad object itself carries. Used by the
   * season rollover, whose reset squads may belong to clubs just moved by promotion/relegation.
   * Throws when the id is not in the save (nothing is written).
   */
  async saveSquadById(saveId: string, squad: Squad): Promise<void> {
    const e = (await this.getSquadIndex(saveId)).byId(squad.id);
    if (!e) throw new Error(`saveSquadById: squad ${squad.id} not found in save ${saveId}`);
    await this.saveSquad(saveId, e.leagueSlug, e.stem, { ...squad, leagueSlug: e.leagueSlug });
  }

  async squadExists(saveId: string, leagueSlug: string, clubParam: string): Promise<boolean> {
    return (await this.getSquadIndex(saveId)).resolve(leagueSlug, clubParam) !== null;
  }

  /**
   * Add squads that are new to the save (e.g. `/import-squads`), each stored under
   * `squad.id` in its league. A candidate is skipped when its id already lives in
   * ANY league of the save (a moved club is never resurrected), when its path or id
   * is already some club's file, or when an earlier candidate took the id or path.
   * Reads the index once and drops it once at the end. Returns how many were written.
   */
  async addNewSquads(saveId: string, candidates: Array<{ leagueSlug: string; stem: string; squad: Squad }>): Promise<number> {
    const index = await this.getSquadIndex(saveId);
    const ids = new Set<string>();
    const paths = new Set<string>();
    let written = 0;
    try {
      for (const { leagueSlug, stem, squad } of candidates) {
        const path = `${leagueSlug}/${squad.id}`;
        if (index.byId(squad.id) || index.resolve(leagueSlug, stem) || index.resolve(leagueSlug, squad.id)) continue;
        if (ids.has(squad.id) || paths.has(path)) continue;
        await this.dal.writeSquad(saveId, leagueSlug, squad.id, squad);
        ids.add(squad.id);
        paths.add(path);
        written++;
      }
    } finally {
      if (written > 0) this.dropSquadIndex(saveId);
    }
    return written;
  }

  /** Move a squad file to another league folder (same stem). No-op when already there. */
  async moveSquad(saveId: string, squadId: string, toLeague: string): Promise<void> {
    const e = (await this.getSquadIndex(saveId)).byId(squadId);
    if (!e) throw new Error(`moveSquad: squad ${squadId} not found in save ${saveId}`);
    if (e.leagueSlug === toLeague) return;
    const squad = await this.dal.readSquad(saveId, e.leagueSlug, e.stem);
    if (!squad) throw new Error(`moveSquad: squad file ${e.leagueSlug}/${e.stem} missing in save ${saveId}`);
    this.dropSquadIndex(saveId);
    await this.dal.writeSquad(saveId, toLeague, e.stem, {
      ...squad,
      leagueSlug: toLeague,
      membershipRev: (squad.membershipRev ?? 0) + 1,
    });
    await this.dal.deleteSquad(saveId, e.leagueSlug, e.stem);
    this.dropSquadIndex(saveId);
  }

  getSquadsInLeague(saveId: string, leagueSlug: string): Promise<Squad[]> {
    return this.dal.listSquadsInLeague(saveId, leagueSlug);
  }

  /** Every squad file in the save with the league folder + file stem it is stored under. */
  listSquadFiles(saveId: string): Promise<SquadFile[]> {
    return this.dal.listSquadFiles(saveId);
  }

  getAllSquads(saveId: string): Promise<Squad[]> {
    return this.dal.listAllSquads(saveId);
  }

  /** Resolve a squadId to the league folder + file stem it is stored under. */
  async resolveSquadId(saveId: string, squadId: string): Promise<{ leagueSlug: string; clubSlug: string } | null> {
    const e = (await this.getSquadIndex(saveId)).byId(squadId);
    return e ? { leagueSlug: e.leagueSlug, clubSlug: e.stem } : null;
  }

  // ── Day logs ───────────────────────────────────────────────────────────────

  getDayLog(saveId: string, date: string): Promise<StoredDayLog | null> {
    return this.dal.readDayLog(saveId, date);
  }

  writeDayLog(saveId: string, date: string, log: StoredDayLog): Promise<void> {
    return this.dal.writeDayLog(saveId, date, log);
  }

  async appendDayEvent(saveId: string, date: string, event: StoredDayEvent): Promise<void> {
    const existing = await this.dal.readDayLog(saveId, date);
    const log: StoredDayLog = existing ?? { saveId, date, events: [] };
    log.events.push(event);
    await this.dal.writeDayLog(saveId, date, log);
  }

  /** Records player moves of the day in its log (`StoredDayLog.transfers`). */
  async appendDayTransfers(saveId: string, date: string, moves: DayTransfer[]): Promise<void> {
    if (moves.length === 0) return;
    const existing = await this.dal.readDayLog(saveId, date);
    const log: StoredDayLog = existing ?? { saveId, date, events: [] };
    await this.dal.writeDayLog(saveId, date, { ...log, transfers: [...(log.transfers ?? []), ...moves] });
  }

  /**
   * Read a stored day log and resolve TransferRefs → full TransferEvents. `seatId`: the asking seat, whose
   * national-team game of the day comes as `nationalMatch`.
   */
  async resolveDayLog(saveId: string, date: string, seatId?: string): Promise<DayLog | null> {
    const stored = await this.dal.readDayLog(saveId, date);
    if (!stored) return null;

    const transfers   = await this.dal.readTransfers(saveId);
    const transferMap = new Map(transfers.map((t) => [t.id, t]));

    const events = stored.events
      .map((e): DayLog["events"][number] | null => {
        if (e.kind === "training" || e.kind === "rest") return { ...e, effects: [] }; // effects are not stored
        if (e.kind !== "transfer_ref") return e;
        const rec = transferMap.get(e.transferId);
        if (!rec) return null;
        const te: TransferEvent = {
          kind:        "transfer",
          transferId:  rec.id,
          playerId:    rec.playerId,
          playerName:  rec.playerName,
          fromSquadId: rec.fromSquadId,
          toSquadId:   rec.toSquadId,
          fee:         rec.fee,
          status:      rec.status,
          reason:      rec.reason,
        };
        return te;
      })
      .filter((e): e is NonNullable<typeof e> => e !== null);

    const nationalMatch = seatId ? stored.nationalMatches?.[seatId] : undefined;
    return { saveId, date, events, ...(nationalMatch ? { nationalMatch } : {}) };
  }

  // ── League-level season data ────────────────────────────────────────────────

  getLeagueMeta(saveId: string, leagueSlug: string): Promise<LeagueSeasonMeta | null> {
    return this.dal.readLeagueMeta(saveId, leagueSlug);
  }

  writeLeagueMeta(saveId: string, meta: LeagueSeasonMeta): Promise<void> {
    return this.dal.writeLeagueMeta(saveId, meta);
  }

  getLeagueStandings(saveId: string, leagueSlug: string): Promise<StandingRow[] | null> {
    return this.dal.readLeagueStandings(saveId, leagueSlug);
  }

  writeLeagueStandings(saveId: string, leagueSlug: string, rows: StandingRow[]): Promise<void> {
    return this.dal.writeLeagueStandings(saveId, leagueSlug, rows);
  }

  getRound(saveId: string, leagueSlug: string, round: number): Promise<RoundFixtures | null> {
    return this.dal.readRound(saveId, leagueSlug, round);
  }

  writeRound(saveId: string, leagueSlug: string, round: number, data: RoundFixtures): Promise<void> {
    return this.dal.writeRound(saveId, leagueSlug, round, data);
  }

  getDateIndex(saveId: string, leagueSlug: string): Promise<LeagueDateIndex | null> {
    return this.dal.readDateIndex(saveId, leagueSlug);
  }

  writeDateIndex(saveId: string, leagueSlug: string, index: LeagueDateIndex): Promise<void> {
    return this.dal.writeDateIndex(saveId, leagueSlug, index);
  }

  writeLeagueSeasonArchive(saveId: string, archive: SeasonArchive): Promise<void> {
    return this.dal.writeLeagueSeasonArchive(saveId, archive);
  }

  readLeagueSeasonArchive(saveId: string, leagueSlug: string, year: number): Promise<SeasonArchive | null> {
    return this.dal.readLeagueSeasonArchive(saveId, leagueSlug, year);
  }

  /** Every competition folder under leagues/ (leagues and cups). */
  listCompetitionSlugs(saveId: string): Promise<string[]> {
    return this.dal.listActiveLeaguesSlugs(saveId);
  }

  /**
   * Find all round numbers active on a given date across all leagues.
   * Returns Map<leagueSlug, roundNumbers[]>.
   * Only reads date-index.json per league (tiny files).
   */
  async getActiveRoundsForDate(
    saveId: string,
    date: string,
    opts: { includeYouth?: boolean; onlyYouth?: boolean } = {},
  ): Promise<Map<string, number[]>> {
    // Youth competitions (u21_/u19_) are never "today's first-team games": the match day, match setup,
    // marking and the day's events must not see them (`.claude/rules/game/youth-competitions.md`).
    const slugs = (await this.dal.listActiveLeaguesSlugs(saveId)).filter((s) =>
      opts.onlyYouth ? isYouthCompSlug(s) : opts.includeYouth || !isYouthCompSlug(s),
    );
    const result = new Map<string, number[]>();
    await Promise.all(
      slugs.map(async (slug) => {
        const index = await this.dal.readDateIndex(saveId, slug);
        const rounds = index?.[date] ?? [];
        if (rounds.length > 0) result.set(slug, rounds);
      }),
    );
    return result;
  }

  /** Clubs with an official (non-youth) fixture on `date`, played or not. */
  async getClubsWithFixtureOn(saveId: string, date: string): Promise<Set<string>> {
    const activeRounds = await this.getActiveRoundsForDate(saveId, date);
    const out = new Set<string>();
    await Promise.all(
      Array.from(activeRounds.entries()).map(async ([slug, rounds]) => {
        const roundData = await Promise.all(rounds.map((r) => this.dal.readRound(saveId, slug, r)));
        for (const rd of roundData) {
          for (const f of rd?.fixtures ?? []) if (f.date === date) { out.add(f.home); out.add(f.away); }
        }
      }),
    );
    return out;
  }

  /**
   * Get all unplayed fixtures scheduled for today across all leagues.
   * Loads only the specific round files needed (not all fixtures).
   */
  async getFixturesForDate(saveId: string, date: string): Promise<Fixture[]> {
    const activeRounds = await this.getActiveRoundsForDate(saveId, date);
    const result: Fixture[] = [];
    await Promise.all(
      Array.from(activeRounds.entries()).map(async ([slug, rounds]) => {
        const roundData = await Promise.all(rounds.map((r) => this.dal.readRound(saveId, slug, r)));
        for (const rd of roundData) {
          if (rd) result.push(...rd.fixtures.filter((f) => f.date === date && !f.played));
        }
      }),
    );
    return result;
  }

  /** Unplayed youth-competition fixtures of `date` (only the u21_/u19_ folders). */
  async getYouthFixturesForDate(saveId: string, date: string): Promise<Fixture[]> {
    const activeRounds = await this.getActiveRoundsForDate(saveId, date, { onlyYouth: true });
    const result: Fixture[] = [];
    for (const [slug, rounds] of [...activeRounds.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      const roundData = await Promise.all(rounds.map((r) => this.dal.readRound(saveId, slug, r)));
      for (const rd of roundData) {
        if (rd) result.push(...rd.fixtures.filter((f) => f.date === date && !f.played));
      }
    }
    return result;
  }

  /**
   * Load all fixtures for one league across all rounds (used for season transition standings).
   */
  async getAllFixturesForLeague(saveId: string, leagueSlug: string): Promise<Fixture[]> {
    const slugs = await this.dal.listActiveLeaguesSlugs(saveId);
    if (!slugs.includes(leagueSlug)) return [];
    const meta = await this.dal.readLeagueMeta(saveId, leagueSlug);
    if (!meta) return [];
    const rounds = await Promise.all(
      Array.from({ length: meta.totalRounds }, (_, i) => this.dal.readRound(saveId, leagueSlug, i + 1)),
    );
    return rounds.flatMap((r) => r?.fixtures ?? []);
  }

  // ── Create save ────────────────────────────────────────────────────────────

  async createSave(body:
    // A world with no human club and no seat (the public world); `leagueSlug` only picks the start date.
    | { worldOnly: true; leagueSlug: string }
    | {
      worldOnly?: false;
      leagueSlug: string;
      leagueName: string;
      clubId:     string;
      clubName:   string;
      clubColors: [string, string];
      formation?:      string;
      tactical_style?: TacticalStyle;
      database?: SaveDatabase;
      manager?:  SaveManager;
      /** The board may sack the manager (`.claude/rules/game/board-fans.md`); default true. */
      sackingEnabled?: boolean;
    }): Promise<SeatMeta> {
    const human = body.worldOnly ? null : body;
    const id  = randomUUID();
    const now = new Date().toISOString();

    // Generate calendars for ALL configured leagues
    const activeLeagues: LeagueSeasonState[] = [];
    let playerLeagueStart: string | undefined;
    // The career's first day: the league start for a cross-year league, 06/01 for a calendar-year one
    // (`careerStartFor`). Rest days and season windows keep the league's own start.
    let playerCareerStart: string | undefined;
    // The seat's seeded rest days (day before / after each of its league's matches).
    let playerLeagueRestDays: string[] = [];

    try {
      const leagueFile = Bun.file(`${DATA_DIR}/leagueData.json`);
      const allLeagueData = (await leagueFile.json()) as Array<{
        slug: string;
        name: string;
        season: string;
        country?: string;
        standings: Array<{ squadId: string; name?: string; colors?: [string, string]; slug?: string }>;
      }>;

      for (const config of LEAGUE_SCHEDULE_CONFIGS) {
        const leagueEntry = allLeagueData.find((l) => l.slug === config.slug);
        if (!leagueEntry) continue;

        const seasonParts = leagueEntry.season.split("-");
        const year = parseInt(seasonParts[0]!, 10);
        const teamIds = leagueEntry.standings.map((s) => s.squadId);

        // The league stops in the FIFA windows and its confederation's summer tournament
        // (`.claude/rules/game/national-teams.md`).
        const blocked = countryBlockedDays(leagueEntry.country, `${year}-01-01`, `${year + 1}-12-31`);
        // The round robin keeps its unshuffled order at career start; a groups-knockout league draws its groups.
        const { meta, rounds, dateIndex } = buildSeasonCalendar(config, teamIds, year, {
          blocked,
          shuffleKey: config.format ? `${id}:${config.slug}:${year}` : undefined,
        });

        await this.dal.writeLeagueMeta(id, meta);
        for (const round of rounds) {
          await this.dal.writeRound(id, config.slug, round.round, round);
        }
        await this.dal.writeDateIndex(id, config.slug, dateIndex);

        // Initialize standings with team display info from leagueData
        const emptyStandings: StandingRow[] = leagueEntry.standings.map((t) => ({
          squadId: t.squadId,
          slug: t.slug,
          name: t.name ?? "",
          colors: t.colors ?? ["#888888", "#ffffff"] as [string, string],
          mp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0, form: [],
        }));
        await this.dal.writeLeagueStandings(id, config.slug, emptyStandings);

        activeLeagues.push({
          leagueSlug:   config.slug,
          leagueName:   leagueEntry.name,
          year:         meta.year,
          start:        meta.start,
          end:          meta.end,
          totalRounds:  meta.totalRounds,
          currentRound: 0,
        });

        if (config.slug === body.leagueSlug) {
          playerLeagueStart = meta.start;
          playerCareerStart = careerStartFor(meta.start, config.crossYear);
          playerLeagueRestDays = meta.restDays ?? [];
        }
      }
    } catch (e) {
      console.error("Failed to generate league calendars:", e);
    }

    const seatId = human ? randomUUID() : "";
    const world: SaveMeta = {
      id,
      name:        human ? (human.clubName ?? "Unnamed Save") : "Public world",
      createdAt:   now,
      updatedAt:   now,
      gameVersion: GAME_VERSION,
      database:    human?.database,
      mode:        "solo",
      seats:       human ? [seatId] : [],
      currentDate: playerCareerStart,
      activeLeagues,
    };
    const seat: SeatState = human ? {
      clubId:     human.clubId,
      clubName:   human.clubName,
      clubColors: human.clubColors,
      leagueSlug: human.leagueSlug,
      leagueName: human.leagueName,
      manager:    human.manager,
      formation:      human.formation      ?? "4-3-3",
      tactical_style: human.tactical_style ?? DEFAULT_TACTICAL_STYLE,
      ...(playerCareerStart ? { careerStart: playerCareerStart } : {}),
      min_energy_to_train: DEFAULT_MIN_ENERGY_TO_TRAIN,
      training_intensity: DEFAULT_TRAINING_INTENSITY,
      sackingEnabled: human.sackingEnabled !== false,
      restDays: playerLeagueRestDays,
    } : ({} as SeatState);
    // The merged view the rest of createSave (and its caller) reads: same shape as before seats.
    const meta: SeatMeta = human ? metaForSeat(world, seatId, seat) : ({ ...world, seatId: "" } as SeatMeta);
    await this.dal.writeMeta(world);
    if (human) await this.dal.writeSeat(id, seatId, seat);

    // Copy all squads from global Data/squads/ into the save-local directory
    const squadsRootSrc = `${DATA_DIR}/squads`;
    const leagues = (await readdir(squadsRootSrc, { withFileTypes: true }))
      .filter((d) => d.isDirectory())
      .map((d) => d.name);

    const squadGlob = new Bun.Glob("*.json");
    let copied = 0;
    // Kept so createContinentalSeason (below) can reuse these already-in-memory squads for
    // clubLevel instead of re-reading every one of them back off disk via getSquadById.
    const squadCache = new Map<string, Squad>();
    let playerSquadId: string | null = null;

    for (const league of leagues) {
      const srcDir = `${squadsRootSrc}/${league}`;
      // Materialized up front (not streamed) so we know the league's club count — and thus its
      // home-game count — before computing each club's wage factor below.
      const paths: string[] = [];
      for await (const p of squadGlob.scan(srcDir)) paths.push(p);
      const homeGames = Math.max(0, paths.length - 1);
      for (const p of paths) {
        const raw   = (await Bun.file(`${srcDir}/${p}`).json()) as Squad;
        const clubSlug = p.replace(".json", "");

        const isPlayerClub = !!human && league === body.leagueSlug && clubSlug === human.clubId;
        if (isPlayerClub) playerSquadId = raw.id;
        const leagueEnd = activeLeagues.find((l) => l.leagueSlug === league)?.end
          ?? defaultSeasonEnd(playerLeagueStart ?? "2026-08-01");
        // The player's club always starts at 0 — the initial balance is the ledger's own
        // broadcasting entry (applyBroadcasting, right after createSave returns), never a
        // client-supplied figure. See .claude/rules/game/finances.md.
        const squad = prepareWorldSquad(raw, { homeGames, leagueEnd, zeroBudget: isPlayerClub });
        // Only the human club simulates staff (`.claude/rules/game/staff.md`): every role near its
        // implicit tier stars, contracts of 1-3 seasons, generated from the save id.
        if (isPlayerClub) {
          // Nationalities and names from the world's players, mostly of the club's own country.
          const { getStaffNameBook, leagueCountryMap } = await import("@/backend/staffNameBook");
          squad.staff = initialStaff(id, squad, { date: meta.currentDate ?? leagueEnd, seasonEnd: leagueEnd }, {
            book: await getStaffNameBook(), home: (await leagueCountryMap()).get(league),
          });
        }
        // Style familiarity (`.claude/rules/game/style-training.md`): human club only; the saved style
        // starts ahead of the rest.
        if (isPlayerClub) squad.styleFamiliarity = initialFamiliarity(meta.tactical_style ?? DEFAULT_TACTICAL_STYLE);
        // Facilities (`.claude/rules/game/facilities.md`): human club only — stands from the capacity,
        // items by the club's revenue percentile in the world.
        if (isPlayerClub) {
          const { startingFacilities } = await import("@/backend/facilityWorld");
          squad.facilities = await startingFacilities(squad, league);
        }

        // Morale (`.claude/rules/game/morale.md`): human club only — everyone at 65, nothing open.
        await this.dal.writeSquad(id, league, clubSlug, isPlayerClub ? initClubMorale(squad) : squad);
        this.squadIndexCache.delete(id);
        squadCache.set(squad.id, squad);
        copied++;
      }
    }

    if (copied === 0) throw new Error("no squads found to copy");

    // Board and fans (`.claude/rules/game/board-fans.md`): 60/60 and the first season objective,
    // from the squads of the player's league (membership = the folder they were copied into).
    if (human && playerSquadId) {
      try {
        const { getLeagueData } = await import("@/backend/advanceDay");
        const { objectiveFromSquads } = await import("@/backend/boardWorld");
        const { initialBoardState } = await import("@/Domain/boardFans/boardFans");
        const { seasonLabel } = await import("@/Domain/history/history");
        const catalog = await getLeagueData();
        const state = activeLeagues.find((l) => l.leagueSlug === body.leagueSlug);
        const leagueSquads = (await this.getSquadIndex(id)).inLeague(body.leagueSlug)
          .map((t) => squadCache.get(t.squadId))
          .filter((s): s is Squad => !!s);
        const objective = objectiveFromSquads({
          squads: leagueSquads,
          playerSquadId,
          leagueSlug: body.leagueSlug,
          zones: catalog.find((l) => l.slug === body.leagueSlug)?.zones ?? [],
          season: state ? seasonLabel(state.year, state.start, state.end) : "",
        });
        seat.board = initialBoardState(playerCareerStart ?? now.slice(0, 10), objective);
        meta.board = seat.board;
        await this.dal.writeSeat(id, seatId, seat);
      } catch (e) {
        logError("board", `save ${id}: failed to set the board objective`, e);
      }
    }

    // Free coaching-staff pool (`.claude/rules/game/staff.md`), seasoned by the human club's league
    // year (the human country's rollover refreshes it).
    {
      const homeYear = activeLeagues.find((l) => l.leagueSlug === body.leagueSlug)?.year;
      const startDate = meta.currentDate ?? playerCareerStart ?? "";
      const { getStaffNameBook } = await import("@/backend/staffNameBook");
      await this.dal.writeStaffPool(id, generatePool(id, String(homeYear ?? startDate.slice(0, 4)), startDate, await getStaffNameBook()));
    }

    // Referees of every country (`.claude/rules/game/referees.md`). A failure leaves the career without referees
    // (matches as before), never without a save.
    try {
      const { createRefereePool } = await import("@/backend/refereeWorld");
      await createRefereePool(this, id, meta.currentDate ?? playerCareerStart ?? now.slice(0, 10));
    } catch (e) {
      logError("referees", `save ${id}: failed to build the referee pool`, e);
    }

    // Manager ranking (`.claude/rules/game/managers.md`): one manager per club, the player's own
    // replacing the imported coach of his club. Start kits never touch this file.
    await this.dal.writeManagers(id, buildInitialManagers([...squadCache.values()], playerSquadId
      ? { squadId: playerSquadId, name: human?.manager?.name?.trim() || human?.clubName || "", seatId, ...(playerCareerStart ? { from: playerCareerStart } : {}) }
      : null, playerCareerStart));

    // National teams (`.claude/rules/game/national-teams.md`): every nation of the world, its Elo and AI coach,
    // and the draws already due. A failure leaves the career without national teams, never without a save.
    try {
      const { createNationalWorld } = await import("@/backend/nationalWorld");
      // From the world's start (the earliest league kickoff): a Brazilian career gets its start kit, whose
      // pre-simulation runs from there; without a kit, `ensureNationalWorld` redraws from the career's day.
      const worldStart = activeLeagues.map((l) => l.start).sort()[0] ?? meta.currentDate ?? now.slice(0, 10);
      await createNationalWorld({ service: this, saveId: id, date: worldStart, index: await this.getSquadIndex(id) });
    } catch (e) {
      logError("national", `save ${id}: failed to create the national teams`, e);
    }

    // The human manager's first contract (`.claude/rules/game/jobs.md` → "Contrato do técnico"):
    // two seasons at the wage of a starting reputation.
    if (human && playerSquadId) {
      try {
        const { managerWeeklyWage, contractUntil, MANAGER_CONTRACT } = await import("@/Domain/managers/managerContract");
        const { managerReputation } = await import("@/Domain/jobs/jobs");
        const squad = squadCache.get(playerSquadId);
        const managers = await this.dal.readManagers(id);
        const start = playerCareerStart ?? now.slice(0, 10);
        const rep = managerReputation(managers, 60, parseInt(start.slice(0, 4), 10), seatId);
        const seasonEnd = activeLeagues.find((l) => l.leagueSlug === body.leagueSlug)?.end ?? defaultSeasonEnd(start);
        seat.managerContract = {
          squadId: playerSquadId,
          wage: managerWeeklyWage(squad?.wageRevenueBasis ?? 0, rep),
          until: contractUntil(seasonEnd, MANAGER_CONTRACT.INITIAL_SEASONS),
          signed: start,
        };
        seat.managerEarnings = 0;
        meta.managerContract = seat.managerContract;
        meta.managerEarnings = 0;
        await this.dal.writeSeat(id, seatId, seat);
      } catch (e) {
        logError("jobs", `save ${id}: failed to set the manager contract`, e);
      }
    }

    // National cups: one per country, over the country's league window (membership = squad folders).
    // Each country is generated independently — one country's failure must not skip the rest.
    try {
      const { getLeagueData, getPyramids } = await import("@/backend/advanceDay");
      const { countryByLeague, createCountryCup } = await import("@/backend/cupWorld");
      const catalog = await getLeagueData();
      const countryOf = countryByLeague(catalog);
      const index = await this.getSquadIndex(id);
      const pyramids = await getPyramids();
      const countries = [...new Set(countryOf.values())].sort();
      for (const country of countries) {
        const ls = activeLeagues.filter((l) => countryOf.get(l.leagueSlug) === country);
        if (ls.length === 0) continue;
        try {
          await createCountryCup({
            service: this, saveId: id, country,
            year: Math.min(...ls.map((l) => l.year)),
            window: { start: ls.map((l) => l.start).sort()[0]!, end: ls.map((l) => l.end).sort().at(-1)! },
            index, countryOf, pyramids,
          });
        } catch (e) {
          console.error(`Failed to generate national cup for ${country}:`, e);
        }
      }
      // Supercopa do Brasil (24/01 of the Brazil season): the two best Série A clubs in the first season.
      const brazil = activeLeagues.filter((l) => countryOf.get(l.leagueSlug) === "Brazil");
      if (brazil.length > 0) {
        try {
          const { createSupercup } = await import("@/backend/cupWorld");
          await createSupercup({
            service: this, saveId: id, year: Math.min(...brazil.map((l) => l.year)), index, catalog, pyramids,
            cupChampion: null, ...(meta.currentDate ? { minDate: meta.currentDate } : {}),
          });
        } catch (e) {
          logError("cups", `save ${id}: failed to generate the Supercopa do Brasil`, e);
        }
      }
    } catch (e) {
      console.error("Failed to generate national cups:", e);
    }

    // Continental competitions: Champions League/Europa League (Europe), Libertadores/
    // Sul-Americana (South America) — one season per continent, each with its own try/catch so
    // one continent's failure never skips the other (or the cups above, or the save itself).
    //
    // The "qualified"/"group" inbox news for the player's club is NOT emitted here: the wizard
    // always calls POST /api/saves/:id/presimulate right after this returns, and for a career that
    // needs a start kit (Brazilian leagues — see .claude/rules/data/openfootball-import.md) that
    // route's applyRandomStartKit OVERWRITES these freshly generated ucl/uel/lib/sud metas with a
    // pre-simulated season (different groups; the kit's r16 is already drawn by its cutoff date —
    // see .claude/rules/game/continental.md). Emitting from this call's `result` would describe a
    // group that no longer exists on disk a moment later. The presimulate route reads
    // `continentalClubStatus` (what's actually on disk after its own kit decision) instead, for
    // both the "kit applied" and "no kit" paths.
    try {
      const { getLeagueData, getPyramids } = await import("@/backend/advanceDay");
      const { createContinentalSeason, seasonDefiningYear } = await import("@/backend/continentalWorld");
      const catalog = await getLeagueData();
      const pyramids = await getPyramids();
      const index = await this.getSquadIndex(id);
      for (const continent of ["Europe", "South America"] as const) {
        try {
          const year = await seasonDefiningYear(continent, activeLeagues, catalog);
          if (year === null) continue;
          await createContinentalSeason({ service: this, saveId: id, continent, year, index, catalog, pyramids, squadCache });
        } catch (e) {
          logError("continental", `save ${id}: failed to generate continental competitions for ${continent}`, e);
        }
      }
    } catch (e) {
      logError("continental", `save ${id}: failed to generate continental competitions`, e);
    }

    // Brazilian state championships (`.claude/rules/game/estaduais.md`): after the Copa do Brasil and the
    // continentals, whose dates they avoid. Only before their first date (a career starting later waits a year).
    try {
      const { getLeagueData, getPyramids } = await import("@/backend/advanceDay");
      const { countryByLeague } = await import("@/backend/cupWorld");
      const { createEstaduais } = await import("@/backend/estaduaisWorld");
      const { ESTADUAIS } = await import("@/Domain/estaduais/config");
      const catalog = await getLeagueData();
      const countryOf = countryByLeague(catalog);
      const brazil = activeLeagues.filter((l) => countryOf.get(l.leagueSlug) === ESTADUAIS.COUNTRY);
      if (brazil.length > 0) {
        const year = Math.min(...brazil.map((l) => l.year));
        if (!meta.currentDate || meta.currentDate <= `${year}-${ESTADUAIS.START_MMDD}`) {
          await createEstaduais({
            service: this, saveId: id, year, index: await this.getSquadIndex(id), catalog, pyramids: await getPyramids(),
          });
        }
      }
    } catch (e) {
      logError("estaduais", `save ${id}: failed to generate the estaduais`, e);
    }

    // League games that clash with a club's cup / continental game (same day or the day before/after) move to
    // a free midweek day (`.claude/rules/game/rescheduling.md`). Before the youth competitions, which read the
    // league dates. A start kit applied later is fixed again by the presimulate route.
    if (meta.currentDate) {
      try {
        const { getLeagueData } = await import("@/backend/advanceDay");
        const { rescheduleFixtureConflicts, syncPlayerRestDays } = await import("@/backend/reschedulingWorld");
        const r = await rescheduleFixtureConflicts({ service: this, saveId: id, minDate: meta.currentDate, catalog: await getLeagueData() });
        if (human) await syncPlayerRestDays(this, id, meta.seatId, r.moves);
      } catch (e) {
        logError("calendar", `save ${id}: failed to reschedule clashing league games`, e);
      }
    }

    // Youth competitions (under-21 / under-19 of every tier-1 league): after the cups and the
    // continentals, whose dates they avoid. One try/catch per country inside.
    try {
      const { getLeagueData, getPyramids } = await import("@/backend/advanceDay");
      const { createYouthCompetitions } = await import("@/backend/youthCompWorld");
      await createYouthCompetitions({
        service: this, saveId: id, index: await this.getSquadIndex(id),
        catalog: await getLeagueData(), pyramids: await getPyramids(), activeLeagues,
      });
    } catch (e) {
      logError("youthComps", `save ${id}: failed to generate the youth competitions`, e);
    }

    // Sponsors (`.claude/rules/game/sponsors.md`): human club only — no contract yet, offers for every slot
    // (after the cups: a cup goal is only asked where the country has one). A failure leaves the club on the old
    // weekly commercial income until its first rollover.
    if (human && playerSquadId) {
      try {
        const { createClubSponsors } = await import("@/backend/sponsorWorld");
        const { worldTopIds } = await import("@/Domain/squad/starLimit");
        await createClubSponsors(this, id, seatId, playerSquadId, {
          date: meta.currentDate ?? playerCareerStart ?? now.slice(0, 10),
          target: seat.board?.objective?.target ?? null, campaign: 0, heat: null,
          top: worldTopIds([...squadCache.values()]), meta: null,
        });
      } catch (e) {
        logError("sponsors", `save ${id}: failed to set up the sponsors`, e);
      }
    }

    return meta;
  }
}

export const saveService = new SaveService();

/**
 * A world squad (from `${DATA_DIR}/squads`) prepared for a save: mental attributes filled, season logs, the
 * finances normalised, the wage factor against the league size (`.claude/rules/AI-clubs/finance.md` → wages:
 * computed once here, carried forward at every rollover; `wageRevenueBasis` is the revenue it was set against) and
 * a fixed-wage contract for every player ending on the league's season end (`.claude/rules/game/contracts.md`).
 * Used by `createSave` and by `ensurePyramidLeagues` (a league added to the world after the save was made).
 */
export function prepareWorldSquad(
  raw: Squad,
  ctx: { homeGames: number; leagueEnd: string; zeroBudget?: boolean },
): Squad {
  fillSquadMentalInPlace(raw);
  const srcFin = raw.finances;
  const squad: Squad = {
    ...raw,
    players: raw.players.map((pl) => ({
      ...pl,
      seasonLog: pl.seasonLog ?? emptySeasonLog(),
    })),
    finances: {
      broadcasting: srcFin?.broadcasting ?? 0,
      commercial:   srcFin?.commercial ?? 0,
      total:        srcFin?.total ?? 0,
      budget:       ctx.zeroBudget ? 0 : (srcFin?.budget ?? 0),
      followers:    srcFin?.followers ?? 0,
    },
  };
  const wageRevenueBasis = clubAnnualRevenue(squad, ctx.homeGames);
  squad.wageFactor = clubWageFactor(wageRevenueBasis, squadCurveBill(squad.players));
  squad.wageRevenueBasis = wageRevenueBasis;
  return withContracts(squad, ctx.leagueEnd);
}
