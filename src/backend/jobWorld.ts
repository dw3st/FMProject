import { trialReputation } from "@/Domain/youth/trials";
import type { ManagerAssets } from "@/Domain/managers/assets";
import { presetsForNewClub } from "@/Domain/tactics/lineupPresets";
import { initClubMorale, stripClubMorale } from "@/Domain/morale/morale";
import { getPyramids } from "@/backend/advanceDay";
import { tierOfLeague } from "@/Domain/season/countryRollover";
import { closeSeatPassage, newPassage, standingsOn } from "@/backend/standingsWorld";
import type { SaveService, SeatMeta } from "@/backend/SaveService";
import type { SquadIndex } from "@/backend/squadIndex";
import { getLeagueData, type LeagueDataEntry } from "@/backend/advanceDay";
import { clubLevel, getCountries } from "@/backend/continentalWorld";
import { expectedPositionFromSquads, objectiveFromSquads } from "@/backend/boardWorld";
import { recordMoney } from "@/backend/FinancialService";
import {
  aiTransferBudgetOf, financialTierOf, naturalFinancialTier, popularityOf, seasonalTransferBudgetFor,
} from "@/Domain/aiFinance/aiClubFinance";
import { initialBoardState } from "@/Domain/boardFans/boardFans";
import { addDays } from "@/Domain/dates";
import { initialFamiliarity } from "@/Domain/familiarity/familiarity";
import { seasonLabel } from "@/Domain/history/history";
import {
  clubPrestiges, eligibleCandidates, employedBand, guaranteedClub, guaranteedOfferDue, managerReputation,
  midSeasonOfferCount, recentTitleBonus, moveHumanManager, pickOfferingClubs, seasonEndOfferCount, unemployedBand,
  unemployedOfferCount, seekingBand, seekingOfferCount, sackHumanManager, type OfferCandidate, type PrestigeBand,
} from "@/Domain/jobs/jobs";
import { countryOfferWeight, idolClubs, licenceReputation, spokenLanguages, type ManagerStudies } from "@/Domain/managers/courses";
import { JOBS } from "@/Domain/jobs/jobsConfig";
import { clubHappyWithManager } from "@/backend/jobSecurityWorld";
import { initialStaff } from "@/Domain/staff/staff";
import { createClubSponsors } from "@/backend/sponsorWorld";
import { buildSponsorMessage } from "@/Domain/sponsors/sponsorMessages";
import { historyOnClubLeft } from "@/Domain/sponsors/sponsors";
import { BOARD_FANS } from "@/Domain/boardFans/boardFansConfig";
import { joinNewClub, leavingTrusted } from "@/Domain/staff/trustedStaff";
import { getStaffNameBook, leagueCountryMap } from "@/backend/staffNameBook";
import { startingFacilities } from "@/backend/facilityWorld";
import { academyToAi } from "@/Domain/youth/youth";
import { scoutingOnClubLeft } from "@/backend/scoutingWorld";
import { toFreeAgent, trimSquadToCap } from "@/Domain/contracts/freeAgents";
import { renewExpiringOnTakeover } from "@/Domain/contracts/expiry";
import { addYearsIso } from "@/Domain/contracts/contracts";
import { CONTRACT_CONFIG } from "@/Domain/contracts/contractConfig";
import { aiRecordFor, autoLineupForFormationWithFitness } from "@/Domain/advanceDay/matchSimulationLineups";
import { formationForSimId } from "@/Domain/matchFormations";
import { sanitizeFollowedLeagues } from "@/Domain/advanceDay/simMode";
import { buildBoardMessage, buildContractMessage, buildJobMessage } from "@/Domain/inbox/inboxEvents";
import { competitionName } from "@/Domain/world/labels";
import { mulberry32, seedFrom } from "@/Domain/rng";
import { DEFAULT_TACTICAL_STYLE } from "@/types/tacticsTypes";
import type { BoardState } from "@/types/boardTypes";
import type { LeagueSeasonState } from "@/types/calendarTypes";
import type { JobOffer, JobWindow } from "@/types/jobTypes";
import type { ManagerRecord } from "@/types/managerTypes";
import type { LeagueData, Squad } from "@/types/playerTypes";
import { logError } from "@/Logger";
import { wageRevenueBasisOf } from "@/Domain/finance/wages";
import { unpaidDebtOf } from "@/Domain/finance/bankLoan";
import type { UnpaidDebt } from "@/types/managerTypes";
import { aiBudgetWithPrize } from "@/Domain/finance/prizes";
import {
  compensationFee, contractUntil, MANAGER_CONTRACT, managerWeeklyWage, offerSeasons, type ManagerContract,
} from "@/Domain/managers/managerContract";
import { vacancyHireOn } from "@/Domain/managers/aiManagers";
import { expireOffers } from "@/Domain/retirement/retirement";
import { directorHandlesContracts } from "@/Domain/responsibilities/director";
import { closeOffersOfSeat, type SeatNudges, type SeatOfferSink } from "@/backend/seatOfferWorld";

/**
 * Job offers and club changes of the human manager — save I/O (`.claude/rules/game/jobs.md`).
 * The model is pure (`src/Domain/jobs`); this file gathers its inputs and applies a change of club.
 */

// ── World ─────────────────────────────────────────────────────────────────────

export interface JobWorld {
  candidates: OfferCandidate[];
  squads: Map<string, Squad>;
  leagueOf: Map<string, string>;
  prestige: Map<string, number>;
  catalog: LeagueDataEntry[];
}

/** Every club of the active leagues as a possible employer, with its prestige. Reads the whole world. */
export async function loadJobWorld(
  service: SaveService, saveId: string, index: SquadIndex, activeLeagues: LeagueSeasonState[],
): Promise<JobWorld> {
  const catalog = await getLeagueData();
  const countries = await getCountries();
  const countryOf = new Map(catalog.map((l) => [l.slug, l.country ?? null] as const));
  const continentOf = new Map(Object.values(countries).map((c) => [c.name, c.continent ?? null] as const));
  const active = new Set(activeLeagues.map((l) => l.leagueSlug));
  const squads = new Map<string, Squad>();
  const leagueOf = new Map<string, string>();
  const prestigeInput: { squadId: string; level: number; tier: ReturnType<typeof financialTierOf> }[] = [];
  for (const squad of await service.getAllSquads(saveId)) {
    const league = index.byId(squad.id)?.leagueSlug;
    if (!league || !active.has(league)) continue;
    let level: number;
    try {
      level = clubLevel(squad);
    } catch {
      continue; // no full XI: not an employer
    }
    squads.set(squad.id, squad);
    leagueOf.set(squad.id, league);
    prestigeInput.push({ squadId: squad.id, level, tier: financialTierOf(squad) });
  }
  const prestige = clubPrestiges(prestigeInput);
  const candidates: OfferCandidate[] = [...squads.values()].map((s) => {
    const country = countryOf.get(leagueOf.get(s.id)!) ?? null;
    return {
      squadId: s.id, prestige: prestige.get(s.id) ?? 0, country,
      continent: country ? continentOf.get(country) ?? null : null,
      ...(s.venue?.city ? { city: s.venue.city } : {}),
    };
  });
  return { candidates, squads, leagueOf, prestige, catalog };
}

// ── Offers ────────────────────────────────────────────────────────────────────

/** One offer from `squadId`, with the objective the board would set and the expected position. */
export async function buildOffer(args: {
  service: SaveService;
  saveId: string;
  world: JobWorld;
  squadId: string;
  window: JobWindow;
  date: string;
  expires: string;
  activeLeagues: LeagueSeasonState[];
  index: SquadIndex;
  /** The manager's reputation (wage of the contract on offer). */
  reputation: number;
  /** D3: compensation owed to the current club if he leaves now. */
  compensation: number;
}): Promise<JobOffer | null> {
  const { world, squadId } = args;
  const squad = world.squads.get(squadId);
  const league = world.leagueOf.get(squadId);
  if (!squad || !league) return null;
  const leagueSquads = args.index.inLeague(league)
    .map((t) => world.squads.get(t.squadId))
    .filter((s): s is Squad => !!s);
  const state = args.activeLeagues.find((l) => l.leagueSlug === league);
  const rank = await currentRank(args.service, args.saveId, league, squadId);
  // Where the club plays (tester report: "which country, which division").
  const country = world.catalog.find((l) => l.slug === league)?.country;
  const pyramid = country ? (await getPyramids())[country] : undefined;
  const tier = pyramid ? tierOfLeague(pyramid, league) ?? undefined : 1;
  const objective = objectiveFromSquads({
    squads: leagueSquads,
    playerSquadId: squadId,
    leagueSlug: league,
    zones: world.catalog.find((l) => l.slug === league)?.zones ?? [],
    season: state ? seasonLabel(state.year, state.start, state.end) : "",
    ...(rank !== null ? { rank } : {}),
  });
  return {
    id: `job_${args.date}_${squadId}`,
    squadId,
    clubName: squad.name,
    leagueSlug: league,
    leagueName: competitionName(league, world.catalog as unknown as LeagueData[], "en"),
    window: args.window,
    date: args.date,
    expires: args.expires,
    objective,
    budget: aiTransferBudgetOf(squad),
    expectedPosition: rank ?? expectedPositionFromSquads(leagueSquads, squadId),
    leagueSize: leagueSquads.length,
    prestige: Math.round((world.prestige.get(squadId) ?? 0) * 1000) / 1000,
    wage: managerWeeklyWage(wageRevenueBasisOf(squad), args.reputation),
    seasons: offerSeasons(world.prestige.get(squadId) ?? 0),
    ...(args.compensation > 0 ? { compensation: args.compensation } : {}),
    ...(country ? { country } : {}),
    ...(tier ? { tier } : {}),
  };
}

/** The club's table position when its league has games played; null before the first round. */
async function currentRank(service: SaveService, saveId: string, league: string, squadId: string): Promise<number | null> {
  const table = (await service.getLeagueStandings(saveId, league)) ?? [];
  const i = table.findIndex((r) => r.squadId === squadId);
  return i >= 0 && table[i]!.mp > 0 ? i + 1 : null;
}

export interface OfferRequest {
  /** The seat whose manager gets the offers (his reputation). */
  seatId: string;
  window: JobWindow;
  date: string;
  /** Last day the offers can be accepted. */
  expires: string;
  managers: ManagerRecord[];
  /** Board confidence used by the reputation (0..100). */
  board: number;
  /** Employed: the human club; unemployed: null. */
  humanSquadId: string | null;
  /** Unemployed: the club he left. */
  unemployed?: { lastClubId: string; since: string; lastOfferDate?: string };
  activeLeagues: LeagueSeasonState[];
  index: SquadIndex;
  /** Clubs with a vacant manager's job (`meta.managerVacancies`): × VACANCY_WEIGHT in the draw. */
  vacant?: Set<string>;
  /** The human manager's current contract (compensation, D3). */
  contract?: ManagerContract;
  /** The clubs with a seat (`.claude/rules/game/multiplayer.md`): no club with a human manager offers a job. */
  excludeClubs?: ReadonlySet<string>;
  /** "Available on the market" (8.9.23): 1..3 offers, smaller clubs allowed. */
  seeking?: boolean;
  /** His belongings: their fame adds to the reputation (8.9.39). */
  assets?: ManagerAssets;
  decor?: readonly string[];
  /** Languages and licences (9.3): licences add reputation, languages and idol clubs weigh the offers. */
  studies?: ManagerStudies;
  /** Reveals of the manager's youth trials (reputation, `youth.md`). */
  trialReveals?: { count: number; top: number };
  nationalityIso?: string;
}

/** Language and idol pull of the seat's manager (9.3, `courses.ts`). */
function offerCountryWeight(req: OfferRequest, candidates: readonly OfferCandidate[]): (country: string | null) => number {
  const spoken = spokenLanguages(req.nationalityIso, req.studies, req.date);
  const me = req.managers.find((m) => m.seatId === req.seatId);
  const countryOf = new Map(candidates.map((c) => [c.squadId, c.country]));
  const idolCountries = new Set([...idolClubs(me, req.date)].map((id) => countryOf.get(id)).filter((c): c is string => !!c));
  return (country) => countryOfferWeight(country, spoken, idolCountries);
}

/**
 * The offers of one window. Draws how many from the reputation first and only reads the world when
 * there is at least one (or a guaranteed offer is due).
 */
export async function generateJobOffers(service: SaveService, saveId: string, req: OfferRequest): Promise<JobOffer[]> {
  const year = parseInt(req.date.slice(0, 4), 10);
  const rep = managerReputation(req.managers, req.board, year, req.seatId, req.assets, req.decor, licenceReputation(req.studies, req.date) + trialReputation(req.trialReveals));
  // The seat is in the seed: two managers of the same world never draw the same offers on the same day.
  const rng = mulberry32(seedFrom(`jobs:${saveId}:${req.seatId}:${req.date}:${req.window}`));
  const count = req.seeking
    ? seekingOfferCount(rng)
    : req.window === "season_end"
    ? seasonEndOfferCount(rep, rng)
    : req.window === "mid_season"
      ? midSeasonOfferCount(rep, recentTitleBonus(req.managers, req.seatId, req.date), rng)
      : unemployedOfferCount(rng);
  const guaranteed = req.window === "unemployed" && !!req.unemployed
    && guaranteedOfferDue({ since: req.unemployed.since, lastOfferDate: req.unemployed.lastOfferDate, date: req.date });
  if (count === 0 && !guaranteed) return [];

  const world = await loadJobWorld(service, saveId, req.index, req.activeLeagues);
  const fromId = req.humanSquadId ?? req.unemployed?.lastClubId ?? "";
  const from = world.candidates.find((c) => c.squadId === fromId);
  const fromPrestige = world.prestige.get(fromId) ?? 0.5;
  const band: PrestigeBand = req.window === "unemployed"
    ? unemployedBand(fromPrestige, rep)
    : req.seeking ? seekingBand(fromPrestige, rep) : employedBand(fromPrestige, rep);
  const exclude = new Set([fromId, ...(req.excludeClubs ?? [])]);
  const eligible = eligibleCandidates(world.candidates, {
    band, exclude,
    ...(req.window === "mid_season" && from?.city ? { rivalCity: from.city } : {}),
  });
  // A few more clubs are drawn than needed: one happy with its manager (secure job, a fresh title) makes no offer.
  const drawn = pickOfferingClubs({
    candidates: eligible, band, count: count + JOBS.content.EXTRA_DRAWS,
    home: { country: from?.country ?? null, continent: from?.continent ?? null }, rng,
    ...(req.vacant ? { vacant: req.vacant } : {}),
    countryWeight: offerCountryWeight(req, world.candidates),
  });
  let picked: OfferCandidate[] = [];
  for (const c of drawn) {
    if (picked.length >= count) break;
    const happy = await clubHappyWithManager(service, saveId, {
      squadId: c.squadId, date: req.date, index: req.index, activeLeagues: req.activeLeagues, managers: req.managers,
      ...(req.vacant ? { vacant: req.vacant } : {}),
    });
    if (!happy) picked.push(c);
  }
  if (picked.length === 0 && guaranteed) {
    const g = guaranteedClub(world.candidates.filter((c) => !exclude.has(c.squadId)), band);
    if (g) picked = [g];
  }
  const out: JobOffer[] = [];
  for (const c of picked) {
    const offer = await buildOffer({
      service, saveId, world, squadId: c.squadId, window: req.window, date: req.date, expires: req.expires,
      activeLeagues: req.activeLeagues, index: req.index, reputation: rep,
      compensation: req.humanSquadId ? compensationFee(req.contract, req.date) : 0,
    });
    if (offer) out.push(offer);
  }
  return out;
}

/** Validity of a season-end offer: until the eve of the club's first match of the new season. */
export function seasonEndExpiry(date: string, firstMatch: string | null): string {
  if (!firstMatch) return addDays(date, JOBS.SEASON_END_FALLBACK_DAYS);
  // At least one full day to answer, even when the new season starts tomorrow.
  const eve = addDays(firstMatch, -1);
  const minimum = addDays(date, 1);
  return eve > minimum ? eve : minimum;
}

// ── Changing club ─────────────────────────────────────────────────────────────

async function ledgerSeasonOf(service: SaveService, saveId: string, league: string, date: string): Promise<number> {
  return (await service.getLeagueMeta(saveId, league))?.year ?? parseInt(date.slice(0, 4), 10);
}

/**
 * The human club becomes an AI club: its balance leaves the ledger (`club_change` "leave"), it gets
 * the AI tier and transfer budget, loses the staff, the style familiarity and the academy (the best
 * 1-2 promoted by the AI rule, the rest to the free agents), and leaves the player's sell list.
 */
export async function releaseHumanClub(
  service: SaveService, saveId: string, seatId: string, args: { squadId: string; date: string; compensation?: number },
  defer?: { sink?: SeatOfferSink; nudges?: SeatNudges },
): Promise<UnpaidDebt | null> {
  const index = await service.getSquadIndex(saveId);
  const entry = index.byId(args.squadId);
  if (!entry) return null;
  const ref = { leagueSlug: entry.leagueSlug, clubSlug: entry.stem };
  let squad = await service.getSquad(saveId, ref.leagueSlug, ref.clubSlug);
  if (!squad) return null;
  // The club turns AI and has no cash: the loan ends here, as a mark on the manager's career.
  const unpaidDebt = unpaidDebtOf(squad, args.date);
  const balance = squad.finances?.budget ?? 0;
  if (balance !== 0) {
    squad = await recordMoney(
      service, saveId, await ledgerSeasonOf(service, saveId, entry.leagueSlug, args.date), ref,
      { date: args.date, kind: "club_change", amount: -balance, label: `Leaving ${squad.name}`, ref: { stage: "leave", clubName: squad.name } }, seatId,
    );
  }
  // The human cap is 36, the AI's 30: the extras (lowest rated, role minimums kept) leave first,
  // before the academy is judged against the AI cap.
  const trimmed = trimSquadToCap(squad);
  const academy = academyToAi(trimmed.squad);
  // The coaching staff stays with the club (`.claude/rules/game/staff.md`): it never goes back to the
  // free pool and costs no severance. As an AI club it stores none and uses the tier's implied stars.
  // Morale, talks and promises end with the club (`.claude/rules/game/morale.md`).
  // Facilities too (`.claude/rules/game/facilities.md`): the AI club uses its tier's implied level;
  // the stadium it has built stays (venue capacity), works in progress are dropped.
  // Sponsors (`.claude/rules/game/sponsors.md`): the contracts end with the human club; as an AI club its sponsors
  // are names derived from its id.
  // His trusted professionals go with the manager (10.7): they wait on the seat for his next club.
  const following = leavingTrusted(academy.squad.staff);
  if (following.length > 0) await service.updateSeat(saveId, seatId, { trustedStaff: following });
  const { staff: _s, styleFamiliarity: _f, facilities: _fac, sponsors: _sp, managerAttributes: _a, youthTraining: _yt, youthGoals: _yg, playerTraining: _pt, bankLoan: _loan, ticketPriceMult: _tp, members: _mem, ...rest } = stripClubMorale(academy.squad);
  const tier = naturalFinancialTier(rest.finances);
  const grant = seasonalTransferBudgetFor(tier, popularityOf(rest));
  // D3: the compensation the manager's new club pays goes half into the AI budget (prize cap).
  // Registration lists stay (the AI keeps the registered players) without the human club's bookkeeping.
  const registrations = rest.registrations
    ? Object.fromEntries(Object.entries(rest.registrations).map(([slug, l]) => {
        const { manual: _m, out: _o, notified: _n, waiting: _w, ...list } = l;
        return [slug, list];
      }))
    : undefined;
  // The sponsor contracts end here; what they were stays with the club for the companies' pages.
  const sponsorHistory = historyOnClubLeft(academy.squad.sponsors, args.date);
  const ai: Squad = {
    ...rest, financialTier: tier, aiTransferBudget: aiBudgetWithPrize(grant, args.compensation ?? 0, grant),
    ...(registrations ? { registrations } : {}),
    // The founder stays on record (crest, no second founding) but is no longer president.
    ...(rest.foundedBy?.seatId === seatId && !rest.foundedBy.left ? { foundedBy: { ...rest.foundedBy, left: args.date } } : {}),
    ...(sponsorHistory.length > 0 ? { sponsorHistory } : {}),
  };
  await service.saveSquad(saveId, ref.leagueSlug, ref.clubSlug, ai);
  const leaving = [...trimmed.released, ...academy.released];
  if (leaving.length > 0) {
    await service.writeFreeAgents(saveId, [
      ...(await service.getFreeAgents(saveId)), ...leaving.map((p) => toFreeAgent(p, args.date)),
    ]);
  }
  const market = await service.getMarket(saveId, seatId);
  // The human's lists, bids, talks and clauses belong to the club he leaves (`.claude/rules/game/negotiation.md`);
  // active loans stay in `loans` so they still end (and return) on their date.
  if (market && (market.playerSellList?.length || market.playerLoanList?.length || market.pendingBids?.length || market.talks || market.sellOnHeld?.length
    || market.preContracts?.length || market.rivalBids?.length || market.lostTargets?.length)) {
    await service.saveMarket(saveId, { ...market, playerSellList: [], playerLoanList: [], pendingBids: [], talks: {}, sellOnHeld: [], preContracts: [], rivalBids: [], lostTargets: [] }, seatId);
  }
  // Offers with other seats (multiplayer part 4) were the old club's: they close, the other side is told.
  // A buffered caller passes `defer`: the messages land after the day's `clearInbox` (`sink`), the socket nudges
  // after its flush (`nudges`).
  await closeOffersOfSeat(service, saveId, seatId, args.date, defer?.sink, defer?.nudges);
  // Scouting (`.claude/rules/game/scouting.md`): missions and prospects stay with the club, the
  // knowledge and shortlist follow the manager, who keeps knowing his old players.
  await scoutingOnClubLeft(service, saveId, seatId, squad.players.map((p) => p.id), args.date);
  // The seat's reborn offers close when it leaves the club (`.claude/rules/game/retirement.md`).
  const retired = await service.getRetired(saveId);
  if (retired.some((r) => r.rebornSeatId === seatId && r.rebornOffer === "pending")) {
    await service.writeRetired(saveId, expireOffers(retired, seatId));
  }
  return unpaidDebt;
}

/**
 * `squadId` becomes the human club: starting balance = the AI seasonal transfer budget it had
 * (`club_change` "arrive"), staff by tier, familiarity, a tactic from its AI formation with the
 * automatic XI, the board and fans at 60 with the objective for this club. Returns the new board
 * and the tactic's formation.
 */
export async function takeOverClub(
  service: SaveService, saveId: string, seatId: string,
  args: {
    squadId: string; date: string; activeLeagues: LeagueSeasonState[]; startBalance?: number;
    /** false: no `club_change` "arrive" entry (a seat added to a world, `addSeat`). Default true. */
    arriveEntry?: boolean;
    /** The club he comes from: his saved tactics follow him, labelled with it. */
    fromClubName?: string;
  },
): Promise<{
  board: BoardState; formation: string; leagueSlug: string; clubName: string; colors: [string, string];
  /** Players whose contract still ends with this season (warning window only). */
  expiring: { id: string; name: string }[];
}> {
  const index = await service.getSquadIndex(saveId);
  const entry = index.byId(args.squadId);
  if (!entry) throw new Error(`takeOverClub: club ${args.squadId} not found`);
  const ref = { leagueSlug: entry.leagueSlug, clubSlug: entry.stem };
  const squad = await service.getSquad(saveId, ref.leagueSlug, ref.clubSlug);
  if (!squad) throw new Error(`takeOverClub: squad ${args.squadId} not found`);

  // What the offer showed (or, without one, the AI budget it has now).
  const start = args.startBalance ?? aiTransferBudgetOf(squad);
  // Contracts that would end at this season's rollover: the AI board's renewals happen now, since
  // the human only renews by hand from here on.
  const state = args.activeLeagues.find((l) => l.leagueSlug === entry.leagueSlug);
  const seasonEnd = state?.end ?? args.date;
  const renewed = renewExpiringOnTakeover({
    squad, date: seasonEnd > args.date ? seasonEnd : args.date, nextSeasonEnd: addYearsIso(seasonEnd, 1),
  }).squad;
  const { financialTier: _t, aiTransferBudget: _b, ...rest } = renewed;
  // The club's starting staff, with the manager's trusted professionals in the place of the weakest of
  // their roles (10.7): two seasons at this club's wage.
  const startingStaff = initialStaff(`${saveId}:${args.squadId}:${args.date}`, squad, { date: args.date, seasonEnd }, {
    book: await getStaffNameBook(), home: (await leagueCountryMap()).get(entry.leagueSlug),
  });
  const following = (await service.getSeat(saveId, seatId))?.trustedStaff ?? [];
  if (following.length > 0) await service.updateSeat(saveId, seatId, { trustedStaff: undefined });
  // Morale starts over at the new club: everyone at 65, no talks or promises.
  const human: Squad = {
    ...initClubMorale(rest),
    finances: { ...(rest.finances ?? { broadcasting: 0, commercial: 0, total: 0, followers: 0 }), budget: 0 },
    staff: following.length > 0 ? joinNewClub(squad, startingStaff, following, { date: args.date, seasonEnd }) : startingStaff,
    styleFamiliarity: initialFamiliarity(DEFAULT_TACTICAL_STYLE),
    // The manager brings his attributes (`.claude/rules/game/achievements.md`).
    managerAttributes: (await service.getAchievements(saveId, seatId)).attributes,
  };
  // Facilities of the club (`.claude/rules/game/facilities.md`): set up from its stadium, tier and revenue.
  human.facilities = await startingFacilities(human, entry.leagueSlug);
  await service.saveSquad(saveId, ref.leagueSlug, ref.clubSlug, human);
  if (args.arriveEntry !== false) {
    await recordMoney(
      service, saveId, await ledgerSeasonOf(service, saveId, entry.leagueSlug, args.date), ref,
      { date: args.date, kind: "club_change", amount: start, label: `Arriving at ${squad.name}`, ref: { stage: "arrive", clubName: squad.name } },
      seatId,
    );
  }

  // Tactic: the formation the AI played with this squad, balanced style, automatic XI.
  const formation = aiRecordFor(human, args.date).id;
  const carried = presetsForNewClub((await service.getTactics(saveId, seatId))?.lineupPresets, args.fromClubName ?? "");
  await service.saveTactics(saveId, {
    formation,
    tactical_style: DEFAULT_TACTICAL_STYLE,
    lineup: autoLineupForFormationWithFitness(human, formationForSimId(formation), args.date),
    assistantRotation: false,
    ...(carried ? { lineupPresets: carried } : {}),
  }, seatId);

  // The new club starts with an empty sell list.
  const market = await service.getMarket(saveId, seatId);
  // The human's lists, bids, talks and clauses belong to the club he leaves (`.claude/rules/game/negotiation.md`);
  // active loans stay in `loans` so they still end (and return) on their date.
  if (market && (market.playerSellList?.length || market.playerLoanList?.length || market.pendingBids?.length || market.talks || market.sellOnHeld?.length
    || market.preContracts?.length || market.rivalBids?.length || market.lostTargets?.length)) {
    await service.saveMarket(saveId, { ...market, playerSellList: [], playerLoanList: [], pendingBids: [], talks: {}, sellOnHeld: [], preContracts: [], rivalBids: [], lostTargets: [] }, seatId);
  }
  // A human club has no AI needs or sell list: its last AI profile would let it bid or sell in the AI's name
  // (`.claude/rules/game/multiplayer.md`).
  const world = await service.getWorldMarket(saveId);
  if (world?.profiles[args.squadId]) {
    const { [args.squadId]: _gone, ...profiles } = world.profiles;
    await service.saveWorldMarket(saveId, { ...world, profiles });
  }
  // One human per club: the other seats' offers from this club close.
  for (const other of await service.listSeats(saveId)) {
    if (other.seatId === seatId || !other.seat.jobOffers?.some((o) => o.squadId === args.squadId)) continue;
    await service.updateSeat(saveId, other.seatId, { jobOffers: other.seat.jobOffers.filter((o) => o.squadId !== args.squadId) });
  }

  // Board and fans at 60 with this club's objective (mid-season: from the current position).
  const catalog = await getLeagueData();
  const leagueSquads = await service.getSquadsInLeague(saveId, entry.leagueSlug);
  const rank = await currentRank(service, saveId, entry.leagueSlug, args.squadId);
  const objective = objectiveFromSquads({
    squads: leagueSquads,
    playerSquadId: args.squadId,
    leagueSlug: entry.leagueSlug,
    zones: catalog.find((l) => l.slug === entry.leagueSlug)?.zones ?? [],
    season: state ? seasonLabel(state.year, state.start, state.end) : "",
    ...(rank !== null ? { rank } : {}),
  });
  // Sponsors (`.claude/rules/game/sponsors.md`): the club's contracts start over with the new manager — offers for
  // every slot, on the squad as it is now (after the arriving balance).
  try {
    const offers = await createClubSponsors(service, saveId, seatId, args.squadId, {
      date: args.date, target: objective?.target ?? null, board: BOARD_FANS.START, ...(state ? { season: state.year } : {}),
    });
    if (offers.length > 0) await service.appendInbox(saveId, buildSponsorMessage({ date: args.date, kind: "offers", offers }), seatId);
  } catch (e) {
    logError("sponsors", `save ${saveId}: failed to set up the sponsors of ${args.squadId}`, e);
  }
  const inWarning = args.date >= addDays(seasonEnd, -CONTRACT_CONFIG.WARNING_DAYS_BEFORE);
  return {
    board: initialBoardState(args.date, objective),
    formation,
    leagueSlug: entry.leagueSlug,
    clubName: squad.name,
    colors: entry.colors,
    expiring: inWarning
      ? human.players.filter((p) => p.contract && p.contract.until <= seasonEnd).map((p) => ({ id: p.id, name: p.name }))
      : [],
  };
}

/**
 * Accepting an offer: the whole switch in one unit of work (the caller flushes a BufferingSaveDAL).
 * Old club → AI (when employed), managers swapped, new club → the player's, the pending offers and
 * their inbox messages drop, and the meta follows the new club.
 */
export async function acceptJobOffer(
  service: SaveService, saveId: string, seatId: string, meta: SeatMeta, offer: JobOffer, nudges?: SeatNudges,
  /** `announce: false`: no "hired" nor board-objective inbox messages (founding an own club sends its own). */
  opts: { announce?: boolean } = {},
): Promise<SeatMeta> {
  const date = meta.currentDate!;
  const activeLeagues = meta.activeLeagues ?? [];
  const index = await service.getSquadIndex(saveId);
  const employedAt = !meta.unemployed && index.byId(meta.clubId) ? meta.clubId : null;
  // D3: leaving mid-contract, the new club compensates the old one (out of the arriving balance).
  // The compensation shown on the offer (what the player saw), never more than the arriving budget.
  const compensation = employedAt ? Math.min(Math.max(0, offer.compensation ?? 0), Math.max(0, offer.budget)) : 0;
  // Friends' league standings (part 5a): the passage at the old club closes before it turns AI (its table position counts).
  const standings = await standingsOn(service, saveId);
  if (employedAt && standings) await closeSeatPassage(service, saveId, seatId, date, "club_change");
  const unpaidDebt = employedAt ? await releaseHumanClub(service, saveId, seatId, { squadId: employedAt, date, compensation }, { nudges }) : null;

  const managers = await service.getManagers(saveId);
  if (managers.length > 0) {
    await service.writeManagers(saveId, moveHumanManager(managers, {
      seatId, toSquadId: offer.squadId, fromSquadId: employedAt, fromClubName: employedAt ? meta.clubName : undefined, date, unpaidDebt,
    }));
  }
  // The old club hires by the AI rule (interim + vacancy, D4); the new one is no longer vacant.
  const vacancies = { ...(meta.managerVacancies ?? {}) };
  delete vacancies[offer.squadId];
  if (employedAt) vacancies[employedAt] = { since: date, hireOn: vacancyHireOn(date, mulberry32(seedFrom(`${saveId}:${employedAt}:${date}:vacancy`))) };

  const taken = await takeOverClub(service, saveId, seatId, {
    squadId: offer.squadId, date, activeLeagues, startBalance: Math.max(0, offer.budget - compensation),
    fromClubName: meta.unemployed?.lastClubName ?? meta.clubName,
  });

  // Inbox: the old club's news stays; every pending offer drops with its message.
  const catalog = await getLeagueData();
  const leagueName = competitionName(taken.leagueSlug, catalog as unknown as LeagueData[], "en");
  const inbox = await service.getInbox(saveId, seatId);
  await service.writeInbox(saveId, inbox.filter((m) => !(m.category === "job" && m.kind === "offer")), seatId);
  if (opts.announce !== false) {
    await service.appendInbox(saveId, buildJobMessage({
      date, kind: "hired", squadId: offer.squadId, clubName: taken.clubName, leagueSlug: taken.leagueSlug, leagueName,
    }), seatId);
  }
  if (taken.board.objective && opts.announce !== false) {
    await service.appendInbox(saveId, buildBoardMessage({ date, kind: "objective", objective: taken.board.objective, leagueName }), seatId);
  }
  // Inside the contract-warning window the 90-day notice was missed: send it now (only when the
  // manager handles contracts; the director decides them himself).
  if (taken.expiring.length > 0 && !directorHandlesContracts(meta.responsibilities)) {
    await service.appendInbox(saveId, buildContractMessage({ date, kind: "expiring", players: taken.expiring }), seatId);
  }
  const newState = activeLeagues.find((l) => l.leagueSlug === taken.leagueSlug);
  // The manager's contract at the new club (`.claude/rules/game/jobs.md` → "Contrato do técnico").
  const newSquad = await service.getSquadById(saveId, offer.squadId);
  const wage = offer.wage ?? managerWeeklyWage(newSquad ? wageRevenueBasisOf(newSquad) : 0, await reputationOf(service, saveId, meta));
  // Past the renewal point of the new league's season (85%), the contract counts from the next season.
  const lateInSeason = !!newState && newState.totalRounds > 0 && newState.currentRound >= newState.totalRounds * MANAGER_CONTRACT.RENEWAL_PROGRESS;
  const until = contractUntil(newState?.end ?? date, (offer.seasons ?? 1) + (lateInSeason ? 1 : 0));

  await service.updateMeta(saveId, { managerVacancies: vacancies });
  await service.updateSeat(saveId, seatId, {
    managerContract: { squadId: offer.squadId, wage, until: until > date ? until : contractUntil(newState?.end ?? date, (offer.seasons ?? 1) + 1), signed: date },
    managerRenewal: undefined,
    managerContractNotices: undefined,
    // The new-career transfer grace never applies to a change of club.
    careerStart: undefined,
    clubId: offer.squadId,
    clubName: taken.clubName,
    clubColors: taken.colors,
    leagueSlug: taken.leagueSlug,
    leagueName,
    followedLeagues: sanitizeFollowedLeagues(meta.followedLeagues ?? [], new Set(catalog.map((l) => l.slug)), taken.leagueSlug),
    formation: taken.formation,
    tactical_style: DEFAULT_TACTICAL_STYLE,
    board: taken.board,
    jobOffers: [],
    jobSeeking: undefined,
    // The new league's mid-season window counts from now (never right after the switch).
    jobsMidSeason: newState ? seasonLabel(newState.year, newState.start, newState.end) : meta.jobsMidSeason,
    unemployed: undefined,
    rotationOverride: undefined,
    press: undefined,
    directorDecisions: undefined,
    matchMarking: undefined,
    youthCallUps: undefined,
    youthCallUpsSkipped: undefined,
    style_focus: undefined,
    // A new club: opponents start reading the manager again (`.claude/rules/game/study.md`).
    tacticLog: undefined,
    // Partnerships belong to the club he left (`.claude/rules/game/partnerships.md`).
    partnerships: undefined,
    ...(standings ? {
      standing: newPassage({ date, clubId: offer.squadId, clubName: taken.clubName, leagueSlug: taken.leagueSlug, board: taken.board }),
    } : {}),
  });
  const next = await service.getSeatMeta(saveId, seatId);
  if (!next) throw new Error(`acceptJobOffer: seat ${saveId}/${seatId} not found`);
  return next;
}

/** The reputation shown on the dashboard (employed: today's board; unemployed: the board at the sacking). */
export async function reputationOf(service: SaveService, saveId: string, meta: SeatMeta): Promise<number> {
  const managers = await service.getManagers(saveId);
  const board = meta.unemployed ? meta.unemployed.board : (meta.board?.board ?? 60);
  const year = parseInt((meta.currentDate ?? "2026").slice(0, 4), 10);
  try {
    return managerReputation(managers, board, year, meta.seatId, meta.managerAssets, meta.managerDecor, licenceReputation(meta.managerStudies, meta.currentDate ?? "") + trialReputation(meta.trialReveals));
  } catch (e) {
    logError("jobs", `save ${saveId}: reputation failed`, e);
    return 0;
  }
}

/**
 * The manager resigns (8.9.23): no severance, no compensation, out on the spot. The club turns AI (interim + vacancy),
 * the seat becomes unemployed (offers every two weeks, like a sacking, but `sacking.reason` is "resigned"). Pending
 * offers stay. The caller flushes a BufferingSaveDAL.
 */
export async function resignFromClub(
  service: SaveService, saveId: string, seatId: string, meta: SeatMeta, nudges?: SeatNudges, fee = 0,
): Promise<void> {
  const date = meta.currentDate!;
  const index = await service.getSquadIndex(saveId);
  const clubId = meta.clubId;
  const entry = index.byId(clubId);
  if (!entry || meta.unemployed) throw new Error("no club");
  const table = (await service.getLeagueStandings(saveId, entry.leagueSlug)) ?? [];
  const pos = table.findIndex((r) => r.squadId === clubId);
  const board = meta.board;
  if (await standingsOn(service, saveId)) await closeSeatPassage(service, saveId, seatId, date, "club_change");
  // The release fee goes to the club (its transfer budget, like an offer's compensation).
  const unpaidDebt = await releaseHumanClub(service, saveId, seatId, { squadId: clubId, date, compensation: fee }, { nudges });
  const managers = await service.getManagers(saveId);
  if (managers.length > 0) {
    await service.writeManagers(saveId, sackHumanManager(managers, { seatId, date, clubName: meta.clubName, left: "resigned", unpaidDebt }));
  }
  const vacancies = { ...(meta.managerVacancies ?? {}) };
  vacancies[clubId] = { since: date, hireOn: vacancyHireOn(date, mulberry32(seedFrom(`${saveId}:${clubId}:${date}:vacancy`))) };
  await service.updateMeta(saveId, { managerVacancies: vacancies });
  await service.updateSeat(saveId, seatId, {
    clubId: "",
    board: undefined,
    press: undefined,
    rotationOverride: undefined,
    tacticLog: undefined,
    partnerships: undefined,
    youthCallUps: undefined,
    youthCallUpsSkipped: undefined,
    managerContract: undefined,
    managerRenewal: undefined,
    managerContractNotices: undefined,
    jobSeeking: undefined,
    // The release fee leaves the manager's own money (never the club's).
    ...(fee > 0 ? { managerSpent: (meta.managerSpent ?? 0) + fee } : {}),
    unemployed: {
      since: date,
      lastClubId: clubId,
      lastClubName: meta.clubName,
      lastLeagueSlug: entry.leagueSlug,
      board: Math.round(board?.board ?? 60),
      nextOfferDate: addDays(date, JOBS.unemployed.FIRST_OFFER_DAYS),
      sacking: {
        date, reason: "resigned", clubName: meta.clubName, leagueName: meta.leagueName,
        position: pos >= 0 && table[pos]!.mp > 0 ? pos + 1 : null,
        board: Math.round(board?.board ?? 60), fans: Math.round(board?.fans ?? 60), record: board?.record ?? { startDate: date, played: 0, wins: 0, draws: 0, losses: 0, titles: [] },
      },
    },
  });
}