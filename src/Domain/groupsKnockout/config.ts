import type { GkStageName } from "@/types/calendarTypes";

export const GROUPS_KNOCKOUT = {
  /** Clubs per group. */
  GROUP_SIZE: 6,
  /** Clubs per group that reach the knockout. */
  QUALIFY: 4,
  /** Knockout stages, first to last (64 → 1). */
  STAGES: ["r64", "r32", "r16", "qf", "sf", "final"] as readonly GkStageName[],
  /** Clubs promoted (the semifinalists). */
  PROMOTED: 4,
} as const;

/** Group rounds for a group of `size` clubs (double round robin). */
export function groupRoundCount(size: number): number {
  return (size - 1) * 2;
}
