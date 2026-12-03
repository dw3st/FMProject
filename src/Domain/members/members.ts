/**
 * Club members (sócio torcedor, tester report f0db9a66, rules approved 2026-12-03).
 *
 * Only the human club keeps a record (`Squad.members`); AI clubs get an estimate for the ranking, no money.
 * - A member pays a monthly fee (day 1 of every month, ledger `gate` with `ref.stage = "members"`) and buys a home
 *   ticket at a discount (25 / 50 / 75%). Members always come: the crowd is at least the members (up to the seats).
 * - Every month the count moves part of the way toward a target set by the stadium, the club's level, the fans meter,
 *   the fee and the discount. A campaign (once a season) adds members at once; titles and promotions add, a relegation
 *   takes away.
 * Pure: `advanceDay.ts` and the routes read and write.
 */
import { clamp } from "@/Domain/math";
import { GATE } from "@/Domain/finance/gate";
import type { FinancialTier } from "@/types/playerTypes";
import type { ClubMembers, MemberDiscount } from "@/types/membersTypes";

export type { ClubMembers, MemberDiscount };

export const MEMBERS = {
  /** Share of the stadium that are members, by the club's financial tier (fans meter 60, default fee and discount). */
  TIER_SHARE: { LOW: 0.15, MEDIUM: 0.25, HIGH: 0.35, ELITE: 0.45 } as Record<FinancialTier, number>,
  /** Never more members than this share of the seats: the rest are sold to the public. */
  MAX_SHARE: 0.85,
  DISCOUNTS: [0.25, 0.5, 0.75] as const,
  DEFAULT_DISCOUNT: 0.5,
  /** Home games a season used to set the default fee (break-even of fee against the ticket discount) and its margin. */
  SEASON_HOME_GAMES: 22,
  DEFAULT_FEE_MARGIN: 1.1,
  /** Fee the manager can set, × the default. */
  FEE_MIN: 0.3,
  FEE_MAX: 3,
  /** Target × (fee / default)^−FEE_ELASTICITY. */
  FEE_ELASTICITY: 1.1,
  /** Target × (1 + DISCOUNT_WEIGHT × (discount − 0.5)). */
  DISCOUNT_WEIGHT: 0.8,
  /** Target × (FANS_BASE + FANS_SPAN × fans / 100); 60 = × 1. */
  FANS_BASE: 0.4,
  FANS_SPAN: 1,
  /** Share of the gap to the target closed each month. */
  MONTHLY_PULL: 0.15,
  /** One campaign a season: + this share of the target at once, costing this share of the yearly revenue. */
  CAMPAIGN_GAIN: 0.12,
  CAMPAIGN_COST: 0.001,
  /** Rollover: champion / promoted × (1 + gain), relegated × (1 − loss). */
  TITLE_GAIN: 0.1,
  PROMOTION_GAIN: 0.08,
  RELEGATION_LOSS: 0.1,
  /** AI estimate: tier share × (AI_BASE + AI_SPAN × popularity / 100). */
  AI_BASE: 0.7,
  AI_SPAN: 0.6,
  /** Months of history kept for the screen. */
  HISTORY: 24,
} as const;

/** Default monthly fee: the ticket discount a member gets over a season, plus a margin, over 12 months (whole euros). */
export function defaultMemberFee(priceMult = 1, discount: number = MEMBERS.DEFAULT_DISCOUNT): number {
  const perGame = GATE.TICKET_PRICE * priceMult * discount;
  return Math.max(1, Math.round((perGame * MEMBERS.SEASON_HOME_GAMES * MEMBERS.DEFAULT_FEE_MARGIN) / 12));
}

export function feeRange(priceMult = 1): { min: number; max: number; default: number } {
  const d = defaultMemberFee(priceMult);
  return { min: Math.max(1, Math.round(d * MEMBERS.FEE_MIN)), max: Math.round(d * MEMBERS.FEE_MAX), default: d };
}

export function isMemberDiscount(v: unknown): v is MemberDiscount {
  return typeof v === "number" && (MEMBERS.DISCOUNTS as readonly number[]).includes(v);
}

const cap = (capacity: number): number => Math.floor(Math.max(0, capacity) * MEMBERS.MAX_SHARE);

export interface MemberTargetInput {
  capacity: number;
  tier: FinancialTier;
  /** Fans meter 0..100 (absent: 60). */
  fans?: number;
  fee: number;
  discount: number;
  /** Comfort and president's price (× the ticket). */
  priceMult?: number;
}

/** Members the club heads for with these settings. */
export function memberTarget(input: MemberTargetInput): number {
  const base = input.capacity * MEMBERS.TIER_SHARE[input.tier];
  const fans = MEMBERS.FANS_BASE + MEMBERS.FANS_SPAN * (input.fans ?? 60) / 100;
  const fee = Math.pow(Math.max(0.01, input.fee / defaultMemberFee(input.priceMult)), -MEMBERS.FEE_ELASTICITY);
  const discount = 1 + MEMBERS.DISCOUNT_WEIGHT * (input.discount - MEMBERS.DEFAULT_DISCOUNT);
  return Math.min(cap(input.capacity), Math.round(base * fans * fee * discount));
}

/** The record a club starts with: the target of the defaults at fans 60. */
export function initialMembers(capacity: number, tier: FinancialTier, priceMult = 1): ClubMembers {
  const fee = defaultMemberFee(priceMult);
  return { count: memberTarget({ capacity, tier, fee, discount: MEMBERS.DEFAULT_DISCOUNT, priceMult }), fee, discount: MEMBERS.DEFAULT_DISCOUNT };
}

/** One month: the count moves toward the target; returns the record and the fees due. */
export function monthlyMembers(m: ClubMembers, month: string, input: MemberTargetInput): { members: ClubMembers; fees: number; changed: boolean } {
  if (m.lastMonth === month) return { members: m, fees: 0, changed: false };
  const target = memberTarget({ ...input, fee: m.fee, discount: m.discount });
  const count = clamp(Math.round(m.count + MEMBERS.MONTHLY_PULL * (target - m.count)), 0, cap(input.capacity));
  const history = [...(m.history ?? []), { month, count }].slice(-MEMBERS.HISTORY);
  return { members: { ...m, count, lastMonth: month, history }, fees: Math.round(count * m.fee), changed: true };
}

/** A campaign: + `CAMPAIGN_GAIN` of the target at once (never past the cap), cost from the yearly revenue. */
export function campaignOf(m: ClubMembers, input: MemberTargetInput, revenue: number): { gain: number; cost: number } {
  const target = memberTarget({ ...input, fee: m.fee, discount: m.discount });
  const gain = Math.max(0, Math.min(cap(input.capacity) - m.count, Math.round(target * MEMBERS.CAMPAIGN_GAIN)));
  return { gain, cost: Math.max(1000, Math.round(revenue * MEMBERS.CAMPAIGN_COST)) };
}

/** The rollover: champion and promoted gain members, relegated lose them. */
export function membersAfterSeason(m: ClubMembers, outcome: { champion: boolean; move: "promoted" | "relegated" | null }, capacity: number): ClubMembers {
  let mult = 1;
  if (outcome.champion) mult *= 1 + MEMBERS.TITLE_GAIN;
  if (outcome.move === "promoted") mult *= 1 + MEMBERS.PROMOTION_GAIN;
  if (outcome.move === "relegated") mult *= 1 - MEMBERS.RELEGATION_LOSS;
  if (mult === 1) return m;
  return { ...m, count: clamp(Math.round(m.count * mult), 0, cap(capacity)) };
}

/** Members in the stadium for a home game: all of them, up to the attendance. */
export const membersAttending = (members: number, attendance: number): number => Math.max(0, Math.min(members, attendance));

/** Gate of a home game with members: the public at full price, the members at their discount. */
export function gateWithMembers(attendance: number, members: number, discount: number, price: number): number {
  const m = membersAttending(members, attendance);
  return Math.round((attendance - m) * price + m * price * (1 - discount));
}

/** AI clubs: an estimate from the seats, the tier and the popularity (nothing simulated). */
export function aiMembersEstimate(capacity: number, tier: FinancialTier, popularity: number): number {
  const share = MEMBERS.TIER_SHARE[tier] * (MEMBERS.AI_BASE + MEMBERS.AI_SPAN * clamp(popularity, 0, 100) / 100);
  return Math.min(cap(capacity), Math.round(capacity * share));
}

// ── Ranking ─────────────────────────────────────────────────────────────────

export type MembersScope = "world" | "country" | "league";
export const MEMBERS_SCOPES: readonly MembersScope[] = ["world", "country", "league"];

export interface MembersClub {
  squadId: string;
  name: string;
  leagueSlug: string;
  country: string | null;
  members: number;
  capacity: number;
  human: boolean;
  /** The count is the club's own record (a human club); else an estimate. */
  real: boolean;
}

export interface MembersRow extends MembersClub {
  rank: number;
}

export interface MembersPageView {
  scope: MembersScope;
  total: number;
  mine: MembersRow | null;
  items: MembersRow[];
}

export function membersPage(
  clubs: readonly MembersClub[],
  opts: { scope: MembersScope; myClubId: string | null; offset: number; limit: number },
): MembersPageView {
  const me = opts.myClubId ? clubs.find((c) => c.squadId === opts.myClubId) : undefined;
  const inScope = opts.scope === "world" || !me
    ? clubs
    : clubs.filter((c) => (opts.scope === "league" ? c.leagueSlug === me.leagueSlug : c.country !== null && c.country === me.country));
  const rows = [...inScope]
    .sort((a, b) => b.members - a.members || a.name.localeCompare(b.name) || a.squadId.localeCompare(b.squadId))
    .map((c, i) => ({ ...c, rank: i + 1 }));
  return {
    scope: opts.scope,
    total: rows.length,
    mine: me ? rows.find((r) => r.squadId === me.squadId) ?? null : null,
    items: rows.slice(opts.offset, opts.offset + opts.limit),
  };
}
