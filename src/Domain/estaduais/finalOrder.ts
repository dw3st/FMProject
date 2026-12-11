import { groupTable } from "@/Domain/continental/groupTable";
import type { Fixture, StateCupMeta } from "@/types/calendarTypes";

/**
 * First-phase order: for one league its table; for groups, interleaved by position (A1, B1, A2, B2…), clubs at the
 * same position by points, goal difference, goals, id. Uses only the first-phase rounds of `fixtures`.
 */
export function firstPhaseOrder(st: StateCupMeta, fixtures: readonly Fixture[]): string[] {
  const firstRounds = st.stages.find((s) => s.name === "first")?.rounds ?? [];
  const fx = fixtures.filter((f) => firstRounds.includes(f.round)) as Fixture[];
  return st.groups
    .flatMap((g) => groupTable(g.clubs, fx).map((row, pos) => ({ row, pos })))
    .sort((x, y) => x.pos - y.pos || y.row.pts - x.row.pts || y.row.gd - x.row.gd || y.row.gf - x.row.gf
      || x.row.squadId.localeCompare(y.row.squadId, undefined, { numeric: true }))
    .map((r) => r.row.squadId);
}

/** Champion, runner-up, other semifinalists (better first-phase position first), then the first-phase table order. */
export function estadualFinalOrder(st: StateCupMeta, fixtures: readonly Fixture[]): string[] {
  const table = firstPhaseOrder(st, fixtures);
  const rank = new Map(table.map((id, i) => [id, i]));
  const byRank = (ids: readonly string[]) => [...ids].sort((a, b) => (rank.get(a) ?? 999) - (rank.get(b) ?? 999));
  const order: string[] = [];
  const seen = new Set<string>();
  const push = (ids: readonly string[]) => {
    for (const id of ids) if (!seen.has(id)) { seen.add(id); order.push(id); }
  };
  if (st.championId) push([st.championId]);
  push(byRank(st.finalists));
  push(byRank(st.semifinalists));
  push(table);
  push(st.groups.flatMap((g) => g.clubs));
  return order;
}
