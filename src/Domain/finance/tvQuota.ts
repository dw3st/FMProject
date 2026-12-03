/**
 * TV quotas by league (12.54): a club's broadcasting no longer stays where its first season left it.
 *
 * - A club that stays in its league moves `PULL` of the way toward the quota of the place it finished: the TV of the
 *   club ranked at that place in the league (the league's own spread, so the world does not inflate).
 * - A promoted club gets at least `PROMOTED_FLOOR` × the lowest TV of the clubs that stay in its new league.
 * Pure: the rollover (`advanceDay.ts`) reads the lists and writes the results.
 */
export const TV_QUOTA = {
  PULL: 0.4,
  PROMOTED_FLOOR: 0.8,
} as const;

/** The quota of a finishing place (1 = champion): the place-th highest TV of the league; beyond the list, the lowest. */
export function tvQuotaOf(leagueTvs: readonly number[], position: number): number | null {
  const sorted = leagueTvs.filter((v) => v > 0).sort((a, b) => b - a);
  if (sorted.length === 0 || position < 1) return null;
  return sorted[Math.min(position, sorted.length) - 1]!;
}

/** The club's TV for the season ahead when it stays in the league. */
export function tvAfterQuota(tv: number, quota: number | null, pull: number = TV_QUOTA.PULL): number {
  if (quota === null) return tv;
  return Math.round(tv + pull * (quota - tv));
}

/** A promoted club's TV: the tier-scaled value, never below the floor of the clubs staying in its new league. */
export function promotedTv(scaledTv: number, stayingPeerTvs: readonly number[], floor: number = TV_QUOTA.PROMOTED_FLOOR): number {
  const peers = stayingPeerTvs.filter((v) => v > 0);
  if (peers.length === 0) return scaledTv;
  return Math.max(scaledTv, Math.round(floor * Math.min(...peers)));
}
