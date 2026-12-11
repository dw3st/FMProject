import { FAME } from "@/Domain/managers/assets";
import { NEGOTIATION } from "@/Domain/negotiation/negotiationConfig";
import { attributeReduce } from "@/Domain/achievements/managerAttributes";
import { moraleDemandMult } from "@/Domain/morale/morale";
import { CONTRACT_CONFIG as C } from "@/Domain/contracts/contractConfig";
import { overallAvg } from "@/Domain/playerRating";
import { playerWeeklyWage, wageFactorOf } from "@/Domain/finance/wages";
import { addDays, daysBetween } from "@/Domain/dates";
import { naturalFinancialTier } from "@/Domain/aiFinance/aiClubFinance";
import type { ContractBonus, PlayerContract, RosterPlayer, Squad } from "@/types/playerTypes";
import { PRODUCTIVITY, expectedWeeklyBonus, productivityAllowed } from "@/Domain/contracts/productivity";
import { clamp } from "@/Domain/math";
import { unitFrom } from "@/Domain/rng";
import {
  ambitionDemandMult, fameDemandMult, compatriotMult, loyaltyRenewalMult, refusesSmallerClub, seasonsAtClub, smallerClubMult, tierStepsDown,
} from "@/Domain/personality/personality";
import { appealDemandMult, facilitiesAppeal, refusesPoorFacilities } from "@/Domain/facilities/facilities";

type ContractRefusal = "lowWage" | "tooManyYears" | "invalidYears" | "smallerClub" | "poorFacilities" | "noProductivity";

/**
 * Where a signing comes from (`.claude/rules/game/personality.md`): the player's current club (a
 * purchase) or his last club (a free agent). Only used to compare the clubs' natural tiers.
 */
export interface DemandContext {
  fromSquad?: Pick<Squad, "finances"> | null;
  /**
   * A renewal at `squad`, his own club (also for one of its players out on loan, who is not in
   * `squad.players`): loyalty applies, no compatriot discount, no smaller-club premium or refusal.
   * Absent = decided by membership of `squad.players`.
   */
  renewal?: boolean;
  /** The human manager's Negotiation attribute (`.claude/rules/game/achievements.md`); absent = neutral. */
  negotiation?: number;
  /** A pre-contract (he arrives without a fee): the wage demand × `FREE_SIGNING.WAGE_PREMIUM`. Free agents pay no premium. */
  freeArrival?: boolean;
  /** A free agent: the day he entered the pool (`FreeAgent.since`); he asks less the longer he waits. */
  freeSince?: string;
  /** Signing a free agent: a veteran (30+) without a club asks less (`freeVeteranMult`). */
  freeAgent?: boolean;
  /** The human manager's fame, 0..1, from his belongings (`fameShare`, 8.9.39): ambitious players ask less to join. */
  fame?: number;
  /** Own-club renewal: why he asks past the tier cap (`renewalBreakouts`); any one lifts it to `RENEWAL_BREAKOUT_CAP`. */
  breakout?: RenewalBreakout[];
}

/** The parts of a wage demand (each a multiplier, 1 = no effect) and whether he refuses the club. */
export interface DemandBreakdown {
  demand: number;
  /** Before personality (curve × importance × youth × morale). */
  base: number;
  ambition: number;
  /** Own-club renewal only. */
  loyalty: number;
  /** A club of his nationality's country (not his own club). */
  compatriot: number;
  /** A club smaller than his current/last one (ambition). */
  smallerClub: number;
  /** Signing only: the human club's training ground (and academy, up to 21) below 50% (`facilitiesAppeal`). */
  facilities: number;
  /** The human manager's Negotiation attribute (×0,95..×1,05; 1 for the AI). */
  negotiation: number;
  /** A free arrival (pre-contract, free agent): `FREE_SIGNING.WAGE_PREMIUM`, else 1. */
  freeArrival: number;
  /** Signing only: the manager's fame (`fameDemandMult`); 1 for a renewal or the AI. */
  fame: number;
  /** Own-club renewal with a contract: the most he asks over the current wage (share, by the club's natural tier). */
  renewalCap?: number;
  /** The breakouts behind a lifted renewal cap. */
  renewalBreakout?: RenewalBreakout[];
  /** A free agent: days in the pool and the discount they bring (`freeWaitMult`). */
  freeDays?: number;
  freeWait: number;
  /** A free agent of 30+: the age discount (`freeVeteranMult`), else 1. */
  freeVeteran: number;
  /** Ambition ≥ 17 and the club two or more tiers smaller. */
  refuses: boolean;
  /** Signing only: ambition ≥ 17 and the training ground below 25%. */
  refusesFacilities: boolean;
}

export interface ContractOfferResult {
  accepted: boolean;
  reason: "ok" | ContractRefusal;
  /** What the player asks per week. */
  demand: number;
}

/** Adds whole years to an ISO date (Feb 29 clamps to Feb 28). */
export function addYearsIso(iso: string, years: number): string {
  const y = Number(iso.slice(0, 4)) + years;
  const rest = iso.slice(4);
  return rest === "-02-29" && !isLeap(y) ? `${y}-02-28` : `${y}${rest}`;
}

function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function teamAverage(squad: Squad): number {
  if (squad.players.length === 0) return 0;
  return squad.players.reduce((s, p) => s + overallAvg(p), 0) / squad.players.length;
}

/** Deterministic 0..1 from a player id (and salt). */
function unit(playerId: string, salt: string): number {
  return unitFrom(`${playerId}:${salt}`);
}

/** Initial contract: deterministic length by age; wage from the shared curve at the club's factor. */
export function initialContract(player: RosterPlayer, squad: Squad, seasonEnd: string): PlayerContract {
  const band = player.age <= C.YOUNG_MAX_AGE ? C.INITIAL_YEARS.young
    : player.age <= C.PRIME_MAX_AGE ? C.INITIAL_YEARS.prime : C.INITIAL_YEARS.veteran;
  const [lo, hi] = band;
  const years = lo + Math.floor(unit(player.id, "initial") * (hi - lo + 1));
  return { until: addYearsIso(seasonEnd, years - 1), wage: playerWeeklyWage(player, wageFactorOf(squad)) };
}

/**
 * Personality multiplier on a wage at `squad` (`.claude/rules/game/personality.md`): ambition
 * always; on a renewal at his own club, loyalty by seasons there; on a signing elsewhere, the
 * compatriot discount and the smaller-club premium (from `ctx.fromSquad`).
 */
function personalityParts(player: RosterPlayer, squad: Squad, ctx: DemandContext = {}) {
  const member = squad.players.some((p) => p.id === player.id);
  const own = ctx.renewal ?? member;
  const steps = own ? 0 : tierStepsDown(ctx.fromSquad, squad);
  return {
    ambition: ambitionDemandMult(player),
    loyalty: own ? loyaltyRenewalMult(player, seasonsAtClub(player, squad.id, true)) : 1,
    compatriot: own ? 1 : compatriotMult(player, squad.country),
    smallerClub: smallerClubMult(player, steps),
    refuses: refusesSmallerClub(player, steps),
    // Poor facilities cost only a signing, never a renewal (the AI has none: 1).
    facilities: own ? 1 : appealDemandMult(facilitiesAppeal(squad, player)),
    refusesFacilities: !own && refusesPoorFacilities(player, squad),
    fame: own || !ctx.fame ? 1 : fameDemandMult(player, ctx.fame, FAME.DEMAND_DISCOUNT),
  };
}

/** Free agent waiting `days` in the pool: × (1 − FREE_WAIT_DISCOUNT × min(1, days / FREE_WAIT_DAYS)). */
export function freeWaitMult(days: number): number {
  return 1 - C.FREE_WAIT_DISCOUNT * clamp(days / C.FREE_WAIT_DAYS, 0, 1);
}

/** A veteran free agent: × (1 − min(FREE_VETERAN_MAX, FREE_VETERAN_PER_YEAR × (age − FREE_VETERAN_FROM))). */
export function freeVeteranMult(age: number): number {
  return 1 - clamp((age - C.FREE_VETERAN_FROM) * C.FREE_VETERAN_PER_YEAR, 0, C.FREE_VETERAN_MAX);
}

/** Why a renewal asks past the tier cap: his star (green prodigy, blue form, gold world top 25) or an individual season award. */
export type RenewalBreakout = "prodigy" | "form" | "top25" | "award";

/** The breakouts of a player, from his world star (`computeStars`) and a running award boost. */
export function renewalBreakouts(player: Pick<RosterPlayer, "awardBoost">, star?: "gold" | "blue" | "green"): RenewalBreakout[] {
  const out: RenewalBreakout[] = [];
  if (star === "gold") out.push("top25");
  if (star === "blue") out.push("form");
  if (star === "green") out.push("prodigy");
  if (player.awardBoost && player.awardBoost.mult >= C.AWARD_BREAKOUT_MIN_MULT) out.push("award");
  return out;
}

/** The most an own-club renewal asks over the current wage, by the club's natural tier (revenue). */
export function renewalRaiseCap(squad: Pick<Squad, "finances">): number {
  return C.RENEWAL_RAISE_CAP[naturalFinancialTier(squad.finances)];
}

/** The demand and its parts (see `DemandBreakdown`). */
export function demandBreakdown(player: RosterPlayer, squad: Squad, _date: string, ctx: DemandContext = {}): DemandBreakdown {
  const avg = teamAverage(squad);
  const rating = overallAvg(player);
  const importance = 1 + clamp(rating - avg, 0, C.IMPORTANCE_CAP) * C.IMPORTANCE_WEIGHT;
  const young = player.age <= C.YOUNG_MAX_AGE && rating >= avg ? C.YOUNG_RISING_BONUS : 1;
  // An unhappy (or furious) player asks more (`.claude/rules/game/morale.md`); no stored morale = 1.
  const base = playerWeeklyWage(player, wageFactorOf(squad)) * importance * young * moraleDemandMult(player);
  const parts = personalityParts(player, squad, ctx);
  const negotiation = attributeReduce(ctx.negotiation);
  const freeArrival = ctx.freeArrival ? NEGOTIATION.FREE_SIGNING.WAGE_PREMIUM : 1;
  const freeDays = ctx.freeSince && _date ? Math.max(0, daysBetween(ctx.freeSince, _date)) : undefined;
  const freeWait = freeDays === undefined ? 1 : freeWaitMult(freeDays);
  const freeVeteran = ctx.freeAgent ? freeVeteranMult(player.age) : 1;
  let demand = base * parts.ambition * parts.loyalty * parts.compatriot * parts.smallerClub * parts.facilities * parts.fame * negotiation * freeArrival * freeWait * freeVeteran;
  // An own-club renewal starts from the current wage (12.28.5): within [current × FLOOR, current × (1 + cap)].
  const current = ctx.renewal ? player.contract?.wage : undefined;
  const breakout = current && ctx.breakout && ctx.breakout.length > 0 ? ctx.breakout : undefined;
  const renewalCap = current && current > 0 ? (breakout ? Math.max(renewalRaiseCap(squad), C.RENEWAL_BREAKOUT_CAP) : renewalRaiseCap(squad)) : undefined;
  if (current && renewalCap !== undefined) demand = clamp(demand, current * C.RENEWAL_FLOOR, current * (1 + renewalCap));
  return {
    demand: Math.round(demand),
    base: Math.round(base),
    ...parts,
    negotiation,
    freeArrival,
    freeWait,
    freeVeteran,
    ...(renewalCap !== undefined ? { renewalCap } : {}),
    ...(breakout ? { renewalBreakout: breakout } : {}),
    ...(freeDays !== undefined ? { freeDays } : {}),
  };
}

/** Weekly wage the player asks for at this club. `date` is part of the signature for future seasonality. */
export function contractDemand(player: RosterPlayer, squad: Squad, date: string, ctx: DemandContext = {}): number {
  return demandBreakdown(player, squad, date, ctx).demand;
}

export function evaluateContractOffer(
  offer: { wage: number; years: number; productivity?: ContractBonus | null },
  player: RosterPlayer,
  squad: Squad,
  date: string,
  ctx: DemandContext = {},
): ContractOfferResult {
  const breakdown = demandBreakdown(player, squad, date, ctx);
  const demand = breakdown.demand;
  // A very ambitious player turns down a much smaller club whatever the terms (`personality.md`).
  if (breakdown.refuses) return { accepted: false, reason: "smallerClub", demand };
  if (breakdown.refusesFacilities) return { accepted: false, reason: "poorFacilities", demand };
  if (!Number.isInteger(offer.years) || offer.years < C.MIN_YEARS || offer.years > C.MAX_YEARS) {
    return { accepted: false, reason: "invalidYears", demand };
  }
  // A single season (to the end of this one) is always on: a veteran free agent signs short (tester report, 4.41.25).
  if (offer.years > 1 && player.age + offer.years > C.MAX_CONTRACT_AGE) return { accepted: false, reason: "tooManyYears", demand };
  // A productivity contract (12.32): 30+, the fixed part at least 60% of the demand, fixed + the expected bonus ≥ demand.
  if (offer.productivity) {
    if (!productivityAllowed(player)) return { accepted: false, reason: "noProductivity", demand };
    if (!Number.isFinite(offer.wage) || offer.wage < demand * PRODUCTIVITY.FIXED_MIN_SHARE) return { accepted: false, reason: "lowWage", demand };
    if (offer.wage + expectedWeeklyBonus(player, offer.productivity) < demand) return { accepted: false, reason: "lowWage", demand };
    return { accepted: true, reason: "ok", demand };
  }
  if (!Number.isFinite(offer.wage) || offer.wage < demand) return { accepted: false, reason: "lowWage", demand };
  return { accepted: true, reason: "ok", demand };
}

/** Longest offer (years) the player accepts by age: at least one season. */
export function maxOfferYears(age: number): number {
  return Math.max(C.MIN_YEARS, Math.min(C.MAX_YEARS, C.MAX_CONTRACT_AGE - age));
}

/** Length (years) the AI offers on a renewal or free signing, by age. */
export function aiRenewalYears(player: RosterPlayer): number {
  if (player.age <= C.YOUNG_MAX_AGE + 3) return C.AI_RENEW_YEARS.young;
  if (player.age <= 30) return C.AI_RENEW_YEARS.prime;
  return C.AI_RENEW_YEARS.veteran;
}

/**
 * Renewal / fresh contract on the current curve: `years` seasons counting the one ending at
 * `seasonEnd` as the first. Wage is the curve at the club's factor (what the AI pays).
 */
export function renewalContract(player: RosterPlayer, squad: Squad, seasonEnd: string, years: number): PlayerContract {
  // The AI pays the curve shaped by his personality (ambition; loyalty on a renewal at his club,
  // the compatriot discount on a signing) — `.claude/rules/game/personality.md`.
  const p = personalityParts(player, squad);
  const wage = Math.round(playerWeeklyWage(player, wageFactorOf(squad)) * p.ambition * p.loyalty * p.compatriot);
  return { until: addYearsIso(seasonEnd, Math.max(0, years - 1)), wage };
}

/**
 * AI renewal rule: decent for the team (rating >= average - margin), young enough, and the new
 * wage fits under the cap. `wageBill` is the club's bill WITHOUT this player's old wage.
 */
export function aiShouldRenew(
  player: RosterPlayer,
  squad: Squad,
  newWage: number,
  wageBill: number,
  maxWageBudget: number,
): boolean {
  if (player.age >= C.AI_RENEW_MAX_AGE) return false;
  if (overallAvg(player) < teamAverage(squad) - C.AI_RENEW_RATING_MARGIN) return false;
  return wageBill + newWage <= maxWageBudget;
}

/** True when the contract ends on or before `date` (+ optional grace days). */
export function isExpired(contract: PlayerContract | undefined, date: string, graceDays = 0): boolean {
  if (!contract) return false;
  return contract.until <= (graceDays > 0 ? addDays(date, graceDays) : date);
}

/** The next May 31 on or after `date` — only a fallback when a squad's league end is unknown. */
export function defaultSeasonEnd(date: string): string {
  const y = Number(date.slice(0, 4));
  return date <= `${y}-05-31` ? `${y}-05-31` : `${y + 1}-05-31`;
}

/** The squad with an initial contract on every player that has none (others untouched). */
export function withContracts(squad: Squad, seasonEnd: string): Squad {
  if (squad.players.every((p) => p.contract)) return squad;
  return {
    ...squad,
    players: squad.players.map((p) => (p.contract ? p : { ...p, contract: initialContract(p, squad, seasonEnd) })),
  };
}

/**
 * End of a contract of `years` seasons signed on `date`. Off-season signings (date past the
 * league's season end, before the country rollover) count from the NEXT season's end.
 */
export function contractEndFor(date: string, seasonEnd: string, years: number): string {
  const base = date > seasonEnd ? addYearsIso(seasonEnd, 1) : seasonEnd;
  return addYearsIso(base, Math.max(0, years - 1));
}

/**
 * End of the manager's renewal (tester report, 8.9.37): `years` is the new contract's length counted from now, like a
 * signing (up to MAX_YEARS, the age cap checked by `evaluateContractOffer`), never shorter than the current contract.
 * Before, the years were added to what was left, so a young player with two seasons to go could never sign five.
 */
export function renewalUntil(player: RosterPlayer, date: string, seasonEnd: string, years: number): string {
  const end = contractEndFor(date, seasonEnd, years);
  const current = player.contract?.until;
  return current && current > end ? current : end;
}

/**
 * Renewal limits: remaining seasons on the current contract plus `years` may not exceed
 * MAX_YEARS, nor run the player past the age cap.
 */
export function renewalWithinLimits(player: RosterPlayer, date: string, seasonEnd: string, years: number): boolean {
  const firstEnd = date > seasonEnd ? addYearsIso(seasonEnd, 1) : seasonEnd;
  const current = player.contract?.until ?? firstEnd;
  const remaining = Math.max(1, Number(current.slice(0, 4)) - Number(firstEnd.slice(0, 4)) + 1);
  if (remaining + years > C.MAX_YEARS) return false;
  return player.age + remaining - 1 + years <= C.MAX_CONTRACT_AGE;
}

/**
 * The human squad's "Renew" call: in his last season (a year or less left), not on loan, young enough for one more
 * season, and not renewed too recently.
 */
export function contractRenewalDue(
  player: Pick<RosterPlayer, "age" | "contract" | "loan">,
  date: string,
): boolean {
  if (!player.contract || player.loan) return false;
  if (player.age + 1 > C.MAX_CONTRACT_AGE) return false;
  return player.contract.until <= addDays(date, C.EARLY_RENEW_DAYS) && renewalAvailableOn(player.contract, date) === null;
}

/** First day a renewed player can be renewed again, or null when he can be now. */
export function renewalAvailableOn(contract: { renewedOn?: string } | undefined, date: string): string | null {
  if (!contract?.renewedOn) return null;
  const on = addDays(contract.renewedOn, C.RENEW_COOLDOWN_DAYS);
  return on > date ? on : null;
}

/** The −/+ step of the weekly wage field: small wages move in small steps, and the buttons land on round numbers. */
export function stepWage(wage: number, dir: 1 | -1): number {
  const size = wage < 5_000 ? 100 : wage < 20_000 ? 500 : wage < 100_000 ? 1_000 : 5_000;
  const next = dir > 0 ? (Math.floor(wage / size) + 1) * size : (Math.ceil(wage / size) - 1) * size;
  return Math.max(0, next);
}
