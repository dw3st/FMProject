import { arriving } from "@/Domain/settling/settling";
import { isMentalKey, mentalStatsFor, type BaseStats } from "@/Domain/mental/mental";
import { stripPlayerMorale } from "@/Domain/morale/morale";
import { aiClubFinance, passesWageGate } from "@/Domain/aiFinance/aiClubFinance";
import { AI_FINANCE_CONFIG } from "@/Domain/aiFinance/aiFinanceConfig";
import { AI_SIGN_MAX_AGE, CONTRACT_CONFIG as C } from "@/Domain/contracts/contractConfig";
import { addYearsIso, aiRenewalYears, contractEndFor, renewalContract } from "@/Domain/contracts/contracts";
import { roundAttr } from "@/Domain/attributes";
import { addDays } from "@/Domain/dates";
import { overallAvg } from "@/Domain/playerRating";
import { generateTransferNeeds, scoreCandidate, teamAvgRating } from "@/Domain/transfer/transferNeeds";
import { getMainRole } from "@/Domain/roles";
import type { MainRole } from "@/Domain/roles";
import type { FreeAgent, RosterPlayer, Squad } from "@/types/playerTypes";
import { unitFrom } from "@/Domain/rng";
import { clubSurnames, drawAcademyName } from "@/Domain/youth/academyNames";

const ROLES: MainRole[] = ["GK", "Defender", "Midfielder", "Forward"];

export const MIN_BY_ROLE: Record<MainRole, number> = { GK: 3, Defender: 7, Midfielder: 7, Forward: 4 };
export const MAX_SQUAD = 30;
/** The human club's cap: most clubs start the world at 30, so the human gets room to sign before selling. */
export { HUMAN_MAX_SQUAD } from "@/Domain/contracts/contractConfig";

export const roleOf = (p: RosterPlayer): MainRole => getMainRole(p.positions[0] ?? "CM");

function unit(key: string): number {
  return unitFrom(key);
}

export function countByRole(players: RosterPlayer[]): Record<MainRole, number> {
  const c: Record<MainRole, number> = { GK: 0, Defender: 0, Midfielder: 0, Forward: 0 };
  for (const p of players) c[roleOf(p)]++;
  return c;
}

/**
 * Filler youngster (17-19) for `role`, deterministic from the squad id + `tag`: a copy of the
 * squad's weakest player of that role (any player if none), name built from the squad's own name
 * tokens. Same idea as the importer's filler youth (`scripts/openfootball/roster.ts`).
 */
function makeYouthPlayer(squad: Squad, role: MainRole, tag: string): RosterPlayer {
  const key = `${squad.id}:${tag}`;
  const inRole = squad.players.filter((p) => roleOf(p) === role);
  const pool = inRole.length > 0 ? inRole : squad.players;
  const template = [...pool].sort((a, b) => overallAvg(a) - overallAvg(b))[0];
  const pick = (salt: string) => squad.players[Math.floor(unit(`${key}:${salt}`) * squad.players.length)];
  const initial = pick("f")?.name.trim()[0] ?? "J";
  const lastParts = pick("l")?.name.trim().split(" ") ?? ["Silva"];
  // The country's name book when the server set it (11.1: these youngsters copied a team-mate's surname).
  const name = drawAcademyName({ seed: key, slot: "refill", nationality: squad.country, surnames: clubSurnames(squad) })
    ?? `${initial}. ${lastParts[lastParts.length - 1]}`;
  const base = template
    ? Object.fromEntries(Object.entries(template.stats).filter(([k]) => !isMentalKey(k)).map(([k, v]) => [k, roundAttr((v as number) - 1)]))
    : {
        passing: 2, vision: 2, finishing: 2, dribbling: 2, speed: 3, acceleration: 3, tackling: 2,
        pressing: 2, stamina: 3, heading: 2, strength: 2, reflex: 0, jump: 0,
      };
  const id = `youth_${squad.id}_${tag}`;
  const age = 17 + Math.floor(unit(`${key}:a`) * 3);
  // Mental keys derived for the youngster (never the template's minus one).
  const stats = mentalStatsFor(base as unknown as BaseStats, age, id);
  return {
    id,
    name,
    age,
    squadId: squad.id,
    preferredFoot: unit(`${key}:p`) < 0.5 ? "left" : "right",
    positions: [role],
    stats: stats as unknown as RosterPlayer["stats"],
    profile: template?.profile ?? { summary: "Young prospect from the academy.", archetype: "Prospect" },
    nationality: squad.country ?? null,
  };
}

/** The human club only gets a youngster to keep a keeper and eleven players. */
export const HUMAN_MIN_XI = 11;

/** A youngster the refill created (`youth_<club>_s2028_25`, `youth_<club>_loan20270517_25`), not an academy graduate. */
export function isFillerYouth(p: Pick<RosterPlayer, "id" | "squadId">): boolean {
  return /^youth_.+_(s\d{4}|loan\d{8})_\d+(_\d+)?$/.test(p.id);
}

export interface RefillResult {
  squad: Squad;
  /** Free agents signed (to be removed from the pool). */
  signed: RosterPlayer[];
  /** Filler youngsters created. */
  youth: RosterPlayer[];
}

/**
 * Season-rollover refill after contract expiries. AI club: while any role is under its minimum or
 * the squad under `MIN_SQUAD_AI`, sign the best free agent of the neediest role that fits the wage
 * cap and is at least as good as the youngster the club would create, else create the youngster (3-year contract). Human club: only a keeper and eleven players, always
 * with youngsters (it never gets players it did not choose).
 */
export function refillSquad(args: {
  squad: Squad;
  pool: FreeAgent[];
  nextSeasonEnd: string;
  isHuman: boolean;
  tagPrefix: string;
  /** Only the role minimums, not the AI's minimum squad total (`replaceAfterSale`). */
  onlyMinimums?: boolean;
}): RefillResult {
  const { pool, nextSeasonEnd, isHuman, tagPrefix } = args;
  let squad = args.squad;
  const signed: RosterPlayer[] = [];
  const youth: RosterPlayer[] = [];
  const taken = new Set<string>();
  // The human club (report 2026-11-24): no fillers to complete a line, only what keeps an XI on the pitch.
  const minTotal = isHuman ? HUMAN_MIN_XI : args.onlyMinimums ? 0 : C.MIN_SQUAD_AI;

  for (let guard = 0; guard < MAX_SQUAD + 8; guard++) {
    const counts = countByRole(squad.players);
    const ratio = (r: MainRole) => counts[r] / MIN_BY_ROLE[r];
    const deficits = isHuman
      ? (counts.GK === 0 ? ["GK" as MainRole] : [])
      : ROLES.filter((r) => counts[r] < MIN_BY_ROLE[r]);
    let role: MainRole | null = null;
    if (deficits.length > 0) role = [...deficits].sort((a, b) => ratio(a) - ratio(b))[0]!;
    else if (squad.players.length < minTotal) role = [...ROLES].sort((a, b) => ratio(a) - ratio(b))[0]!;
    // The 30-player cap never blocks a role minimum (a lopsided full squad still gets its missing GK).
    if (!role || (deficits.length === 0 && squad.players.length >= MAX_SQUAD)) break;

    // The youngster the club would create instead: a free agent must be at least this good (a free keeper whose
    // attributes had decayed to zero joined an ELITE club because he was the best free keeper under 35).
    // The tag is the squad size, and the same size can come round again with the same prefix (three loans back
    // on one day each leave the squad at the same size): never reuse an id already at the club.
    const ids = new Set([...squad.players, ...(squad.youth ?? [])].map((p) => p.id));
    let tag = `${tagPrefix}_${squad.players.length}`;
    for (let n = 2; ids.has(`youth_${squad.id}_${tag}`); n++) tag = `${tagPrefix}_${squad.players.length}_${n}`;
    const fallback = makeYouthPlayer(squad, role, tag);
    let added: RosterPlayer | null = null;
    if (!isHuman) {
      const floor = overallAvg(fallback);
      const fin = aiClubFinance(squad);
      const candidates = pool
        .filter((f) => !taken.has(f.player.id) && roleOf(f.player) === role && f.player.age < AI_SIGN_MAX_AGE && overallAvg(f.player) >= floor)
        .map((f) => f.player)
        .sort((a, b) => overallAvg(b) - overallAvg(a));
      for (const p of candidates) {
        const contract = renewalContract(p, squad, nextSeasonEnd, aiRenewalYears(p));
        // Headroom: stay clear of the "tight" threshold so the refill never tips a club into it.
        if (fin.wageBill + contract.wage > fin.maxWageBudget * (AI_FINANCE_CONFIG.NEAR_LIMIT_RATIO - C.REFILL_HEADROOM)) continue;
        if (!passesWageGate(fin, contract.wage, 0)) continue;
        added = { ...arriving(p, squad), squadId: squad.id, contract, arrival: { squadId: squad.id, kind: "free", on: nextSeasonEnd } };
        taken.add(p.id);
        signed.push(added);
        break;
      }
    }
    if (!added) {
      added = { ...fallback, contract: renewalContract(fallback, squad, nextSeasonEnd, C.YOUTH_CONTRACT_YEARS) };
      youth.push(added);
    }
    squad = { ...squad, players: [...squad.players, added] };
  }
  return { squad, signed, youth };
}

export interface FreeAgentTickResult {
  squads: Squad[];
  /** Ids of squads that changed. */
  changedIds: Set<string>;
  signedIds: Set<string>;
}

/**
 * Daily AI hiring from the free pool: a handful of random AI clubs each run their own needs
 * (`generateTransferNeeds`) and sign the best free agent of the most urgent fitting need, fee 0,
 * wage-gated, contract by age from the club's season end.
 */
export function freeAgentTick(args: {
  squads: Squad[];
  pool: FreeAgent[];
  date: string;
  rng: () => number;
  /** Clubs with a human manager (every seat): never hire from the free pool here. */
  excludeSquadIds?: ReadonlySet<string>;
  seasonEndOf: (squad: Squad) => string;
  clubsPerDay?: number;
}): FreeAgentTickResult {
  const { pool, date, rng, excludeSquadIds, seasonEndOf } = args;
  const squads = [...args.squads];
  const changedIds = new Set<string>();
  const signedIds = new Set<string>();
  if (pool.length === 0) return { squads, changedIds, signedIds };

  const eligible = squads.map((_, i) => i).filter((i) => !excludeSquadIds?.has(squads[i]!.id));
  const n = Math.min(args.clubsPerDay ?? C.FREE_AGENT_CLUBS_PER_DAY, eligible.length);
  for (let k = 0; k < n; k++) {
    const idx = eligible.splice(Math.floor(rng() * eligible.length), 1)[0]!;
    const squad = squads[idx]!;
    if (squad.players.length >= MAX_SQUAD) continue;
    const finance = aiClubFinance(squad);
    if (finance.hiring === "frozen") continue;
    const profile = generateTransferNeeds(squad, date, rng);
    const needs = (finance.hiring === "tight" ? profile.needs.filter((x) => x.intentType === "cover_need") : profile.needs)
      .sort((a, b) => b.urgency - a.urgency);
    const avg = teamAvgRating(squad);
    for (const need of needs) {
      let best: { player: RosterPlayer; score: number } | null = null;
      for (const f of pool) {
        const p = f.player;
        if (signedIds.has(p.id) || roleOf(p) !== need.position || p.age >= AI_SIGN_MAX_AGE) continue;
        const rating = overallAvg(p);
        if (rating < need.targetMin || rating > need.targetMax) continue;
        if (need.intentType === "future_investment" && p.age > 23) continue;
        const contract = renewalContract(p, squad, seasonEndOf(squad), aiRenewalYears(p));
        contract.until = contractEndFor(date, seasonEndOf(squad), aiRenewalYears(p));
        if (finance.wageBill + contract.wage > finance.maxWageBudget * (AI_FINANCE_CONFIG.NEAR_LIMIT_RATIO - C.REFILL_HEADROOM)) continue;
        if (!passesWageGate(finance, contract.wage, 0)) continue;
        const score = scoreCandidate(p, need, 0, 1, rng, [], avg);
        if (!best || score > best.score) best = { player: p, score };
      }
      if (!best) continue;
      const contract = renewalContract(best.player, squad, seasonEndOf(squad), aiRenewalYears(best.player));
      contract.until = contractEndFor(date, seasonEndOf(squad), aiRenewalYears(best.player));
      squads[idx] = { ...squad, players: [...squad.players, { ...arriving(best.player, squad), squadId: squad.id, contract, arrival: { squadId: squad.id, kind: "free", on: date } }] };
      signedIds.add(best.player.id);
      changedIds.add(squad.id);
      break;
    }
  }
  return { squads, changedIds, signedIds };
}

/**
 * Drops free agents nobody will sign: a year after the release, 180 days for players of 30 to 34
 * and, for 35+ (no AI club signs them), see `idleVeterans` (they retire after 60 days).
 */
export function pruneFreeAgents(pool: FreeAgent[], date: string): FreeAgent[] {
  const keepSince = addYearsIso(date, -1);
  const seniorSince = addDays(date, -C.FREE_SENIOR_DAYS);
  return pool.filter((f) => f.since > keepSince && (f.player.age < C.FREE_SENIOR_AGE || f.since > seniorSince));
}

/** Free agents of 35+ unsigned for `FREE_VETERAN_RETIRE_DAYS`: they retire (the caller writes the records). */
export function idleVeterans(pool: FreeAgent[], date: string): { kept: FreeAgent[]; retiring: FreeAgent[] } {
  const cutoff = addDays(date, -C.FREE_VETERAN_RETIRE_DAYS);
  const kept: FreeAgent[] = [];
  const retiring: FreeAgent[] = [];
  for (const f of pool) (f.player.age >= AI_SIGN_MAX_AGE && f.since <= cutoff ? retiring : kept).push(f);
  return { kept, retiring };
}

/** At least one official game for a club: a history row with games, or games this season. */
export function hasPlayedOfficial(p: RosterPlayer): boolean {
  if ((p.seasonLog?.appearances ?? 0) > 0) return true;
  return (p.history ?? []).some((r) => r.apps > 0);
}

/**
 * The rollover's releases that never played an official game (mostly filler youngsters whose
 * 3-year contract ran out) leave the world at once instead of filling the free pool for a year.
 * Only entries in `newIds` (released today) are checked; older pool entries stay.
 */
export function dropNeverPlayed(pool: FreeAgent[], newIds: Set<string>): FreeAgent[] {
  return pool.filter((f) => !newIds.has(f.player.id) || hasPlayedOfficial(f.player));
}

/** A released player enters the pool healthy and with no club/contract. */
/**
 * A squad above `cap` (a human club handed to the AI: the human cap is 36, the AI's 30) keeps the
 * best: the lowest-rated players go, never one on loan from another club (he goes back on his date)
 * and never one that would leave his role below `MIN_BY_ROLE`.
 */
export function trimSquadToCap(squad: Squad, cap = MAX_SQUAD): { squad: Squad; released: RosterPlayer[] } {
  if (squad.players.length <= cap) return { squad, released: [] };
  const counts = countByRole(squad.players);
  const released: RosterPlayer[] = [];
  const ranked = [...squad.players].filter((p) => !p.loan && !p.deferredTo).sort((a, b) => overallAvg(a) - overallAvg(b));
  for (const p of ranked) {
    if (squad.players.length - released.length <= cap) break;
    const role = roleOf(p);
    if (counts[role] <= MIN_BY_ROLE[role]) continue;
    counts[role]--;
    released.push(p);
  }
  const gone = new Set(released.map((p) => p.id));
  return { squad: { ...squad, players: squad.players.filter((p) => !gone.has(p.id)) }, released };
}

export function toFreeAgent(player: RosterPlayer, date: string): FreeAgent {
  // A sell-on clause or a loan ends with the contract (`.claude/rules/game/negotiation.md`).
  // Morale is the human club's only (`.claude/rules/game/morale.md`).
  return { player: { ...stripPlayerMorale(player), squadId: "", contract: undefined, injury: undefined, sellOn: undefined, loan: undefined, deferredTo: undefined, awardBoost: undefined }, since: date };
}

/**
 * After a sale to a human club (`humanBuyBlocked`): an AI seller left below a role minimum signs a replacement the
 * same day, the best free agent of the role that fits its wage bill, else a youngster. Null when nothing is missing.
 */
export function replaceAfterSale(seller: Squad, pool: FreeAgent[], seasonEnd: string, tag: string): RefillResult | null {
  const counts = countByRole(seller.players);
  if (!ROLES.some((r) => counts[r] < MIN_BY_ROLE[r])) return null;
  // Only the missing roles: never top the squad up to the AI's usual total here.
  const r = refillSquad({ squad: seller, pool, nextSeasonEnd: seasonEnd, isHuman: false, tagPrefix: tag, onlyMinimums: true });
  return r.squad === seller ? null : r;
}
