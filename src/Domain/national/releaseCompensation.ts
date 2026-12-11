/**
 * Club compensation for players released to a national team (12.61, like FIFA's Club Benefits): only for a
 * tournament (World Cup, Euro, Copa América), a fixed amount per player and per day of the call-up, both ends
 * included. FIFA windows pay nothing (as in real football).
 */
import { daysBetween } from "@/Domain/dates";

export const RELEASE_COMPENSATION = {
  /** EUR per player per day, by tournament prefix (`wc_2030`, `euro_2028`, `copa_2028`). */
  PER_DAY: { wc: 10_000, euro: 8_000, copa: 6_000 } as Record<string, number>,
} as const;

/** EUR per player per day for a call-up of this competition; 0 outside a tournament. */
export function releasePerDay(competition: string | undefined): number {
  if (!competition) return 0;
  return RELEASE_COMPENSATION.PER_DAY[competition.split("_")[0]!] ?? 0;
}

/** EUR for one player released from `from` to `until` (both inclusive). */
export function releaseCompensation(competition: string | undefined, from: string, until: string): number {
  const perDay = releasePerDay(competition);
  if (perDay <= 0) return 0;
  return perDay * Math.max(1, daysBetween(from, until) + 1);
}
