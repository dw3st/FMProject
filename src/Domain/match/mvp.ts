import type { MatchPlayerStats } from "@/types/dayLogTypes";

/**
 * Best player of a match: the highest rating among the players who played (a rating and a stat row).
 * Ties: more goals, then more assists, then the lower id (stable). Null when nobody has a rating.
 */
export function matchMvp(
  ratings: Record<string, number>,
  stats: Record<string, MatchPlayerStats>,
): string | null {
  let best: string | null = null;
  for (const [id, r] of Object.entries(ratings)) {
    const s = stats[id];
    if (!s || !Number.isFinite(r)) continue;
    if (best === null) { best = id; continue; }
    const br = ratings[best]!;
    const bs = stats[best]!;
    if (r > br
      || (r === br && (s.goals > bs.goals
        || (s.goals === bs.goals && (s.assists > bs.assists || (s.assists === bs.assists && id < best)))))) best = id;
  }
  return best;
}
