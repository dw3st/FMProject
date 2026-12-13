import { ESTADUAIS } from "@/Domain/estaduais/config";
import { promotedPoolClubs, type PoolClubResult } from "@/Domain/estaduais/promotion";

export interface PoolClub { id: string; state: string; level: number }

/**
 * Final order of the estaduais pool league at the Brazil rollover: the `slots` promoted clubs first (promotion order,
 * `promotedPoolClubs`), then the rest by level (descending, ties by id).
 *
 * Rank inside a state: the order of the state's estadual (`finalOrderByState`, from `estadualFinalOrder`) keeping only
 * pool clubs; a pool club that did not play it ranks after those who did, by level. A state with no estadual this
 * year (a save without them, a state below the minimum) ranks its pool clubs by level only.
 */
export function poolFinalOrder(
  pool: readonly PoolClub[],
  finalOrderByState: ReadonlyMap<string, readonly string[]>,
  slots: number = ESTADUAIS.EXCHANGE,
): string[] {
  const byLevel = (a: PoolClub, b: PoolClub) => b.level - a.level || a.id.localeCompare(b.id, undefined, { numeric: true });
  const byState = new Map<string, PoolClub[]>();
  for (const c of pool) {
    if (!c.state) continue;
    const list = byState.get(c.state) ?? [];
    list.push(c);
    byState.set(c.state, list);
  }
  const results: PoolClubResult[] = [];
  for (const [state, clubs] of byState) {
    const order = finalOrderByState.get(state) ?? [];
    const pos = new Map(order.map((id, i) => [id, i]));
    const ranked = [...clubs].sort((a, b) => {
      const pa = pos.get(a.id) ?? Infinity;
      const pb = pos.get(b.id) ?? Infinity;
      if (pa !== pb) return pa - pb;
      return byLevel(a, b);
    });
    ranked.forEach((c, i) => results.push({ id: c.id, state, rank: i + 1 }));
  }
  const promoted = promotedPoolClubs(results, slots);
  const up = new Set(promoted);
  const rest = pool.filter((c) => !up.has(c.id)).sort(byLevel).map((c) => c.id);
  return [...promoted, ...rest];
}
