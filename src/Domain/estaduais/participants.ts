import { ESTADUAIS } from "@/Domain/estaduais/config";

export interface EstadualClub { id: string; state: string; tier: number; level: number }

/**
 * Clubs of each state: every Série A–D club (tier ≤ 4) plus the pool clubs, at most MAX_CLUBS. Over the cap, the
 * series clubs always stay and the pool clubs with the highest level fill the rest. States with fewer than 4 clubs
 * (SEMIFINALISTS) get no championship.
 * Each id list is ordered: series clubs by level, then the chosen pool clubs by level.
 */
export function estadualParticipants(clubs: readonly EstadualClub[]): Map<string, string[]> {
  const byState = new Map<string, EstadualClub[]>();
  for (const c of clubs) (byState.get(c.state) ?? byState.set(c.state, []).get(c.state)!).push(c);
  const out = new Map<string, string[]>();
  const order = (a: EstadualClub, b: EstadualClub) => b.level - a.level || a.id.localeCompare(b.id, undefined, { numeric: true });
  for (const [state, list] of byState) {
    const series = list.filter((c) => c.tier <= 4).sort(order);
    const pool = list.filter((c) => c.tier > 4).sort(order);
    const room = Math.max(0, ESTADUAIS.MAX_CLUBS - series.length);
    const chosen = [...series, ...pool.slice(0, room)];
    if (chosen.length < ESTADUAIS.SEMIFINALISTS) continue;
    out.set(state, chosen.map((c) => c.id));
  }
  return out;
}
