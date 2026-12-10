import { groupTable, type GroupRow } from "@/Domain/continental/groupTable";
import type { Fixture } from "@/types/calendarTypes";

/** Standard bracket order of seeds 1..n (n a power of two): [1, n, n/2, n/2+1, …]. */
export function bracketSlotOrder(n: number): number[] {
  let order = [1];
  while (order.length < n) {
    const size = order.length * 2;
    order = order.flatMap((s) => [s, size + 1 - s]);
  }
  return order;
}

/** The `qualify` best of each group, ranked: group position, points, goal difference, goals, id. */
export function rankQualifiers(
  groups: readonly { clubs: string[] }[],
  groupFixtures: readonly Fixture[],
  qualify: number,
): string[] {
  const rows: { row: GroupRow; pos: number }[] = [];
  for (const g of groups) {
    groupTable(g.clubs, groupFixtures as Fixture[]).slice(0, qualify).forEach((row, i) => rows.push({ row, pos: i }));
  }
  rows.sort((x, y) =>
    x.pos - y.pos || y.row.pts - x.row.pts || y.row.gd - x.row.gd || y.row.gf - x.row.gf
    || x.row.squadId.localeCompare(y.row.squadId));
  return rows.map((r) => r.row.squadId);
}
