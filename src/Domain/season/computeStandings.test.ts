import { expect, test } from "bun:test";
import { computeStandings } from "@/Domain/season/computeStandings";

test("knockout fixtures (tieId) never count in the table", () => {
  const teams = [{ squadId: "a", name: "A" }, { squadId: "b", name: "B" }] as never;
  const fx = [
    { id: "1", date: "2027-03-01", competition: "x", round: 1, home: "a", away: "b", played: true, result: { home: 1, away: 0 } },
    { id: "2", date: "2027-09-01", competition: "x", round: 11, home: "a", away: "b", played: true, result: { home: 5, away: 0 }, tieId: "x_2027_r64_1", leg: 1 },
  ] as never;
  const rows = computeStandings(teams, fx, "x");
  expect(rows.find((r) => r.squadId === "a")!.gf).toBe(1);
});

test("a pool league with no fixtures gives every club a row with no games", () => {
  const teams = [{ squadId: "a", name: "A" }, { squadId: "b", name: "B" }] as never;
  const rows = computeStandings(teams, [], "x");
  expect(rows).toHaveLength(2);
  for (const r of rows) expect([r.mp, r.pts, r.gf, r.ga]).toEqual([0, 0, 0, 0]);
});
