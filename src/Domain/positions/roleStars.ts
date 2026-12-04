import type { PlayerStatsRecord, RosterPlayer } from "@/types/playerTypes";
import { aptitudeFor, slotValue } from "@/Domain/positions/positionAptitude";

/** Stars of a player in a role, against the best other player of the squad in that role (spec 2026-12-04). */
export const ROLE_STARS = {
  /** Slot value per star (one star = this much better or worse than the reference). */
  STEP: 0.4,
  /** The reference player has 3 stars. */
  MID: 3,
  MIN: 0.5,
  MAX: 5,
  /** Hidden attributes (knowledge < 20) count as the middle of the scale. */
  HIDDEN_VALUE: 5,
} as const;

export interface RoleStarsRange { low: number; high: number }

const roundHalf = (x: number) => Math.round(x * 2) / 2;
const clampStars = (x: number) => Math.max(ROLE_STARS.MIN, Math.min(ROLE_STARS.MAX, roundHalf(x)));

function shifted(player: RosterPlayer, delta: number, hidden: boolean): RosterPlayer {
  const stats: Record<string, number> = { ...(player.stats as unknown as Record<string, number>) };
  for (const k of Object.keys(stats)) {
    const v = hidden ? ROLE_STARS.HIDDEN_VALUE : stats[k]!;
    stats[k] = Math.max(0, Math.min(10, v + delta));
  }
  return { ...player, stats: stats as unknown as PlayerStatsRecord };
}

/**
 * Stars of `player` in `role`: 3 + (his slot value − the best other squad player's) / STEP, in half
 * stars, 0.5..5. No reference (alone in the squad): 5 at his natural role, else the formula against 0.
 * With the scout's noise (≥ 0.5) or hidden attributes: a range over the attributes ∓ noise.
 */
export function roleStars(
  player: RosterPlayer,
  squadPlayers: RosterPlayer[],
  role: string,
  opts: { noise?: number; hidden?: boolean } = {},
): RoleStarsRange {
  const others = squadPlayers.filter((p) => p.id !== player.id);
  const ref = others.length ? Math.max(...others.map((p) => slotValue(p, role))) : null;
  const starsOf = (p: RosterPlayer) => {
    if (ref === null) {
      return aptitudeFor(p, role) === "natural"
        ? ROLE_STARS.MAX
        : clampStars(ROLE_STARS.MID + slotValue(p, role) / ROLE_STARS.STEP);
    }
    return clampStars(ROLE_STARS.MID + (slotValue(p, role) - ref) / ROLE_STARS.STEP);
  };
  const noise = opts.noise ?? 0;
  if (!opts.hidden && noise < 0.5) {
    const s = starsOf(player);
    return { low: s, high: s };
  }
  const width = opts.hidden ? 2 : noise;
  return { low: starsOf(shifted(player, -width, !!opts.hidden)), high: starsOf(shifted(player, width, !!opts.hidden)) };
}
