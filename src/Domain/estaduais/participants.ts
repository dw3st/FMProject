import { ESTADUAIS } from "@/Domain/estaduais/config";

export interface EstadualClub { id: string; state: string; tier: number; level: number }

/**
 * Clubs of each state, at most MAX_CLUBS (the first phase only has FIRST_PHASE_DATES dates): the Série A–D clubs
 * (tier ≤ 4) first, the highest series first and by level within it, then the pool clubs by level. São Paulo has more
 * series clubs than the cap, so its lowest Série D clubs stay out. States with fewer than 4 clubs (SEMIFINALISTS) get
 * no championship. Each id list is ordered strongest first: series by level, then pool by level.
 */
export function estadualParticipants(clubs: readonly EstadualClub[]): Map<string, string[]> {
  const byState = new Map<string, EstadualClub[]>();
  for (const c of clubs) (byState.get(c.state) ?? byState.set(c.state, []).get(c.state)!).push(c);
  const out = new Map<string, string[]>();
  const order = (a: EstadualClub, b: EstadualClub) => b.level - a.level || a.id.localeCompare(b.id, undefined, { numeric: true });
  for (const [state, list] of byState) {
    const series = list.filter((c) => c.tier <= 4).sort(order);
    const pool = list.filter((c) => c.tier > 4).sort(order);
    const byTier = [...series].sort((a, b) => a.tier - b.tier || order(a, b)).slice(0, ESTADUAIS.MAX_CLUBS);
    const kept = new Set(byTier.map((c) => c.id));
    const room = ESTADUAIS.MAX_CLUBS - kept.size;
    const chosen = [...series.filter((c) => kept.has(c.id)), ...pool.slice(0, room)];
    if (chosen.length < ESTADUAIS.SEMIFINALISTS) continue;
    out.set(state, chosen.map((c) => c.id));
  }
  return out;
}
