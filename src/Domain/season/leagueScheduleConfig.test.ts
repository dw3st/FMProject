import { describe, expect, test } from "bun:test";
import { LEAGUE_SCHEDULE_CONFIGS } from "@/Domain/season/leagueScheduleConfig";

describe("LEAGUE_SCHEDULE_CONFIGS", () => {
  test("carrega do JSON com as ligas originais", () => {
    const slugs = LEAGUE_SCHEDULE_CONFIGS.map((c) => c.slug);
    for (const s of ["premier_league", "bundesliga", "la_liga", "serie_a", "ligue_1", "brazil_serie_a", "brazil_serie_b", "brazil_serie_c"]) {
      expect(slugs).toContain(s);
    }
  });
  test("slugs únicos e campos válidos", () => {
    const slugs = LEAGUE_SCHEDULE_CONFIGS.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const c of LEAGUE_SCHEDULE_CONFIGS) {
      expect(c.seasonStartMMDD).toMatch(/^\d{2}-\d{2}$/);
      expect(c.seasonEndMMDD).toMatch(/^\d{2}-\d{2}$/);
      expect(c.matchDays.length).toBeGreaterThan(0);
    }
  });
  test("ligas de ano civil começam em 02-05 (alinhado aos startKits), menos o Brasil", () => {
    for (const c of LEAGUE_SCHEDULE_CONFIGS.filter((c) => !c.crossYear && !c.slug.startsWith("brazil_"))) {
      expect(c.seasonStartMMDD).toBe("02-05");
    }
  });
  test("o Brasil segue as datas da CBF", () => {
    const of = (slug: string) => LEAGUE_SCHEDULE_CONFIGS.find((c) => c.slug === slug)!;
    expect([of("brazil_serie_a").seasonStartMMDD, of("brazil_serie_a").seasonEndMMDD, of("brazil_serie_a").midweekUntil])
      .toEqual(["01-27", "12-01", "03-07"]);
    expect([of("brazil_serie_b").seasonStartMMDD, of("brazil_serie_b").seasonEndMMDD]).toEqual(["03-20", "11-27"]);
    expect([of("brazil_serie_c").seasonStartMMDD, of("brazil_serie_c").seasonEndMMDD]).toEqual(["04-04", "10-31"]);
    expect([of("brazil_serie_d").seasonStartMMDD, of("brazil_serie_d").seasonEndMMDD]).toEqual(["04-04", "09-12"]);
  });
});
