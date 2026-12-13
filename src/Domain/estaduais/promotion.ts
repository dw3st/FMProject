import { ESTADUAIS } from "@/Domain/estaduais/config";

export interface PoolClubResult { id: string; state: string; rank: number }  // rank inside its state (1 = best)

/**
 * The `slots` pool clubs that go up: one per state (its best), then extra rounds to the states with the most pool clubs
 * (one extra each per round, ties by state code) until the slots are full or no pool club is left. Returns ids in
 * promotion order.
 */
export function promotedPoolClubs(clubs: readonly PoolClubResult[], slots: number = ESTADUAIS.EXCHANGE): string[] {
  const byState = new Map<string, PoolClubResult[]>();
  for (const c of clubs) {
    const list = byState.get(c.state) ?? [];
    list.push(c);
    byState.set(c.state, list);
  }
  for (const list of byState.values()) list.sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id));
  const states = [...byState.keys()].sort();
  const bySize = [...states].sort((a, b) => byState.get(b)!.length - byState.get(a)!.length || a.localeCompare(b));

  const out: string[] = [];
  for (const s of states) {
    if (out.length >= slots) return out;
    out.push(byState.get(s)![0]!.id);
  }
  for (let round = 1; out.length < slots; round++) {
    let added = false;
    for (const s of bySize) {
      if (out.length >= slots) return out;
      const c = byState.get(s)![round];
      if (c) { out.push(c.id); added = true; }
    }
    if (!added) break;
  }
  return out;
}
