import { groupTable } from "@/Domain/continental/groupTable";
import type { Fixture, GroupsKnockoutMeta } from "@/types/calendarTypes";
import type { StandingRow } from "@/types/playerTypes";

/**
 * Final order of a groups-knockout season: champion, runner-up, then each stage's losers (latest stage first,
 * better seed first), then the non-qualifiers by group position, points, goal difference, goals, id.
 * Nothing played → by `levelOf` descending. `fixtures` = every fixture of the season (groups and knockout).
 */
export function groupsKnockoutFinalOrder(
  gk: GroupsKnockoutMeta,
  fixtures: readonly Fixture[],
  levelOf: (id: string) => number,
): string[] {
  const all = gk.groups.flatMap((g) => g.clubs);
  if (!fixtures.some((f) => f.played) && Object.keys(gk.seeds).length === 0) {
    return [...all].sort((a, b) => levelOf(b) - levelOf(a) || a.localeCompare(b));
  }
  const seed = (id: string) => gk.seeds[id] ?? 999;
  const order: string[] = [];
  const seen = new Set<string>();
  const push = (ids: readonly string[]) => {
    for (const id of ids) if (!seen.has(id)) { seen.add(id); order.push(id); }
  };

  if (gk.championId) push([gk.championId]);
  push([...gk.finalists].sort((a, b) => seed(a) - seed(b)));
  push([...gk.semifinalists].sort((a, b) => seed(a) - seed(b)));
  // Earlier stages, latest first: clubs that played a stage, by seed.
  for (const stage of [...gk.stages].reverse()) {
    const inStage = new Set(fixtures.filter((f) => stage.rounds.includes(f.round)).flatMap((f) => [f.home, f.away]));
    push([...inStage].sort((a, b) => seed(a) - seed(b)));
  }
  const groupFx = fixtures.filter((f) => gk.groupRounds.includes(f.round));
  const rest = gk.groups.flatMap((g) => groupTable(g.clubs, groupFx as Fixture[]).map((row, pos) => ({ row, pos })))
    .sort((x, y) => x.pos - y.pos || y.row.pts - x.row.pts || y.row.gd - x.row.gd || y.row.gf - x.row.gf
      || x.row.squadId.localeCompare(y.row.squadId));
  push(rest.map((r) => r.row.squadId));
  push(all);
  return order;
}

/** `rows` in `order`; ids not in `rows` are skipped, rows not in `order` go last. */
export function reorderRows(rows: readonly StandingRow[], order: readonly string[]): StandingRow[] {
  const byId = new Map(rows.map((r) => [r.squadId, r]));
  const inOrder = new Set(order);
  const out = order.map((id) => byId.get(id)).filter((r): r is StandingRow => !!r);
  for (const r of rows) if (!inOrder.has(r.squadId)) out.push(r);
  return out;
}
