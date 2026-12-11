import { describe, expect, test } from "bun:test";
import { buildWindowContext } from "@/backend/marketWindowWorld";
import type { LeagueDataEntry } from "@/backend/advanceDay";
import type { SquadIndex } from "@/backend/squadIndex";
import type { LeagueSeasonState } from "@/types/calendarTypes";

const catalog = [
  { slug: "brazil_serie_a", country: "Brazil" },
  { slug: "brazil_serie_c", country: "Brazil" },
  { slug: "premier_league", country: "England" },
] as unknown as LeagueDataEntry[];

const state = (leagueSlug: string, start: string, end: string): LeagueSeasonState =>
  ({ leagueSlug, leagueName: leagueSlug, year: 2027, start, end, totalRounds: 38, currentRound: 0 });

const index = {
  byId: (id: string) => (id === "br1" ? { leagueSlug: "brazil_serie_c" } : id === "en1" ? { leagueSlug: "premier_league" } : undefined),
} as unknown as SquadIndex;

const ctx = (date: string) => buildWindowContext({
  date,
  activeLeagues: [
    state("brazil_serie_a", "2027-02-05", "2027-12-06"),
    state("brazil_serie_c", "2027-02-05", "2027-12-06"),
    state("premier_league", "2026-08-15", "2027-05-17"),
  ],
  catalog,
  pyramids: {},
  index,
  seats: [{ seatId: "s1", clubId: "br1", careerStart: "2027-05-01" }, { seatId: "s2", clubId: "en1" }],
});

describe("fixed transfer windows in the world context", () => {
  test("Brazil uses the CBF windows, England stays derived", () => {
    const w = ctx("2027-05-01");
    expect(w.ofLeague("brazil_serie_a")).toMatchObject({ open: false, opensOn: "2027-07-19" });
    expect(w.ofLeague("brazil_serie_c")).toMatchObject({ open: false, opensOn: "2027-07-19" });
    expect(w.ofLeague("premier_league")).toMatchObject({ open: false, opensOn: "2027-05-31" });
    expect(w.countries().find((c) => c.country === "Brazil")?.status.opensOn).toBe("2027-07-19");
    expect(ctx("2027-02-20").ofLeague("brazil_serie_a")).toMatchObject({ open: true, until: "2027-03-02" });
  });

  test("a Brazilian seat keeps the career grace on the fixed windows", () => {
    const w = ctx("2027-05-01");
    expect(w.seat("s1").today).toMatchObject({ open: true, until: "2027-05-30" });
    expect(w.seat("s1").on("2027-06-10")).toMatchObject({ open: false, opensOn: "2027-07-19" });
    expect(w.seat("s2").today.opensOn).toBe("2027-05-31");
  });
});
