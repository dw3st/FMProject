import { describe, expect, test } from "bun:test";
import { countryBlockedDays } from "@/Domain/national/fifaCalendar";
import { generateLeagueCalendar } from "@/Domain/season/generateCalendar";
import { LEAGUE_SCHEDULE_CONFIGS } from "@/Domain/season/leagueScheduleConfig";

function pairKey(home: string, away: string): string {
  return [home, away].sort().join("|");
}

/** Round-robin of `teams` with the first configured league's schedule, renamed to `slug`. */
function calendarOf(slug: string, teams: string[]) {
  const config = { ...LEAGUE_SCHEDULE_CONFIGS[0]!, slug };
  const result = generateLeagueCalendar(config, teams, 2025);
  return { fixtures: result.rounds.flatMap((r) => r.fixtures), meta: result.meta };
}

describe("generateLeagueCalendar round-robin", () => {
  test("double round-robin for 4 teams yields 12 fixtures", () => {
    const teams = ["a", "b", "c", "d"];
    const { fixtures } = calendarOf("prem", teams);

    expect(fixtures.length).toBe(12);
  });

  test("each league pair meets twice (home and away once each)", () => {
    const teams = ["a", "b", "c", "d"];
    const { fixtures } = calendarOf("prem", teams);

    const counts = new Map<string, number>();
    for (const f of fixtures) {
      const k = pairKey(f.home, f.away);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }

    const pairCount = (teams.length * (teams.length - 1)) / 2;
    expect(counts.size).toBe(pairCount);
    for (const n of counts.values()) {
      expect(n).toBe(2);
    }
  });

  test("second leg reverses home and away for the same structural pairing", () => {
    const teams = ["a", "b", "c", "d"];
    const { fixtures } = calendarOf("prem", teams);

    const roundsPerLeg = teams.length - 1;
    const firstLeg = fixtures.filter((f) => f.round <= roundsPerLeg);
    const secondLeg = fixtures.filter((f) => f.round > roundsPerLeg);

    expect(firstLeg.length).toBe(6);
    expect(secondLeg.length).toBe(6);

    const firstByPair = new Map<string, { home: string; away: string }>();
    for (const f of firstLeg) {
      firstByPair.set(pairKey(f.home, f.away), { home: f.home, away: f.away });
    }
    for (const f of secondLeg) {
      const k = pairKey(f.home, f.away);
      const first = firstByPair.get(k);
      expect(first).toBeDefined();
      expect(f.home).toBe(first!.away);
      expect(f.away).toBe(first!.home);
    }
  });

  test("assigns sequential ids and competition slug on every fixture", () => {
    const teams = ["x", "y"];
    const { fixtures } = calendarOf("liga", teams);

    expect(fixtures.length).toBe(2);
    for (let i = 0; i < fixtures.length; i++) {
      expect(fixtures[i]!.id).toBe(`fix_${String(i + 1).padStart(4, "0")}`);
      expect(fixtures[i]!.competition).toBe("liga");
      expect(fixtures[i]!.played).toBe(false);
      expect(fixtures[i]!.result).toBeNull();
    }
  });

  test("round numbers run 1 .. 2*(n-1) and dates are ordered by round", () => {
    const teams = ["a", "b", "c", "d"];
    const { fixtures, meta } = calendarOf("prem", teams);

    const roundsPerLeg = teams.length - 1;
    const totalRounds = roundsPerLeg * 2;

    const byRound = new Map<number, string[]>();
    for (const f of fixtures) {
      const list = byRound.get(f.round) ?? [];
      list.push(f.date);
      byRound.set(f.round, list);
    }

    for (let r = 1; r <= totalRounds; r++) {
      expect(byRound.has(r)).toBe(true);
    }

    let prev = "";
    for (let r = 1; r <= totalRounds; r++) {
      const dates = byRound.get(r)!;
      const d = dates[0]!;
      if (prev) expect(d >= prev).toBe(true);
      prev = d;
    }

    expect(fixtures[0]!.date >= meta.start).toBe(true);
    expect(fixtures[fixtures.length - 1]!.date <= meta.end).toBe(true);
  });

  test("odd team count uses bye without emitting bye in fixtures", () => {
    const teams = ["a", "b", "c"];
    const { fixtures } = calendarOf("div", teams);

    for (const f of fixtures) {
      expect(f.home).not.toBe("__bye__");
      expect(f.away).not.toBe("__bye__");
    }

    // 3 teams: 3*2 = 6 fixtures
    expect(fixtures.length).toBe(6);
  });
});

describe("generateLeagueCalendar venues", () => {
  /** Longest run of home (or away) games of each club, over the whole season in round order. */
  const venueRuns = (teams: string[], fixtures: { round: number; home: string; away: string }[]) => {
    const byRound = [...fixtures].sort((a, b) => a.round - b.round);
    return teams.map((t) => {
      const seq = byRound.filter((f) => f.home === t || f.away === t).map((f) => f.home === t);
      let run = 1;
      let max = 1;
      for (let i = 1; i < seq.length; i++) {
        run = seq[i] === seq[i - 1] ? run + 1 : 1;
        max = Math.max(max, run);
      }
      const firstLeg = seq.slice(0, Math.ceil(seq.length / 2));
      return { max, homesFirstLeg: firstLeg.filter(Boolean).length, gamesFirstLeg: firstLeg.length };
    });
  };
  for (const size of [18, 19, 20, 24]) {
    test(`${size} clubs: no club more than 2 in a row at home or away, half the first leg at home (±1)`, () => {
      const teams = Array.from({ length: size }, (_, i) => `t${i + 1}`);
      const { fixtures } = calendarOf("prem", teams);
      for (const r of venueRuns(teams, fixtures)) {
        expect(r.max).toBeLessThanOrEqual(2);
        expect(Math.abs(r.homesFirstLeg * 2 - r.gamesFirstLeg)).toBeLessThanOrEqual(1);
      }
      const pairs = new Map<string, number>();
      for (const f of fixtures) pairs.set(`${f.home}>${f.away}`, (pairs.get(`${f.home}>${f.away}`) ?? 0) + 1);
      for (const a of teams) for (const b of teams) if (a !== b) expect(pairs.get(`${a}>${b}`)).toBe(1);
    });
  }
});

describe("generateLeagueCalendar season window", () => {
  const dateOf = (d: string) => Date.parse(d + "T12:00:00Z");

  // Regression (season-rollover smoke): baseWeekOffset + match-day snapping pushed the last rounds
  // past the league's `end` (and Brazil's first round before `start`). The country rollover runs
  // on `end`, so rounds dated after it were never played and silently lost.
  test("every round of every configured league falls inside [start, end], in round order", () => {
    const outside: string[] = [];
    for (const config of LEAGUE_SCHEDULE_CONFIGS) {
      for (const size of [8, 11, 16, 18, 19, 20, 22, 30]) {
        for (const year of [2024, 2025, 2026]) {
          const teams = Array.from({ length: size }, (_, i) => `t${i}`);
          const { meta, rounds } = generateLeagueCalendar(config, teams, year);
          let prev = "";
          for (const r of rounds) {
            const d = r.fixtures[0]!.date;
            if (d < meta.start || d > meta.end || (prev && d <= prev)) {
              outside.push(`${config.slug} ${year} n=${size} round ${r.round} ${d} (${meta.start}..${meta.end}, prev ${prev})`);
            }
            prev = d;
          }
          expect(rounds.length).toBe(2 * ((size % 2 ? size + 1 : size) - 1));
        }
      }
    }
    expect(outside.slice(0, 5)).toEqual([]);
  });

  test("Serie A 2024 ends by 2025-05-18 and Brazil 2024 starts on or after 2024-01-27", () => {
    const serieA = LEAGUE_SCHEDULE_CONFIGS.find((c) => c.slug === "serie_a")!;
    const brazil = LEAGUE_SCHEDULE_CONFIGS.find((c) => c.slug === "brazil_serie_a")!;
    const teams = Array.from({ length: 20 }, (_, i) => `t${i}`);
    const a = generateLeagueCalendar(serieA, teams, 2024).rounds.flatMap((r) => r.fixtures.map((f) => f.date)).sort();
    const b = generateLeagueCalendar(brazil, teams, 2024).rounds.flatMap((r) => r.fixtures.map((f) => f.date)).sort();
    expect(a.at(-1)! <= "2025-05-18").toBe(true);
    expect(b[0]! >= "2024-01-27").toBe(true);
    // Still spread over the season, not piled up at the end.
    expect(dateOf(a.at(-1)!) - dateOf(a[0]!)).toBeGreaterThan(250 * 86_400_000);
  });

  test("with blocked days (FIFA windows, tournaments) every league fits, off the blocks, ≥ 3 days apart", () => {
    const bad: string[] = [];
    // The CBF windows are short: Série C (20 clubs, Apr–Oct) cannot fit 30 clubs around a summer
    // tournament, and Série D is groups + knockout (22 dates, own test in groupsKnockout/season).
    const sizesOf = (slug: string) =>
      slug === "brazil_serie_d" ? [] : slug === "brazil_serie_c" ? [10, 18, 20] : [10, 18, 20, 30];
    for (const config of LEAGUE_SCHEDULE_CONFIGS) {
      for (const size of sizesOf(config.slug)) {
        for (const year of [2026, 2028, 2030]) {
          const teams = Array.from({ length: size }, (_, i) => `t${i}`);
          const blocked = countryBlockedDays("Brazil", `${year}-01-01`, `${year + 1}-12-31`);
          const { meta, rounds } = generateLeagueCalendar(config, teams, year, { blocked });
          let prev = "";
          for (const r of rounds) {
            const d = r.fixtures[0]!.date;
            if (d < meta.start || d > meta.end || blocked.has(d) || (prev && dateOf(d) - dateOf(prev) < 3 * 86_400_000)) {
              bad.push(`${config.slug} ${year} n=${size} round ${r.round} ${d}`);
            }
            prev = d;
          }
        }
      }
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });

  test("no blocked day in the window = the calendar of before", () => {
    const pl = LEAGUE_SCHEDULE_CONFIGS.find((c) => c.slug === "premier_league")!;
    const teams = Array.from({ length: 20 }, (_, i) => `t${i}`);
    const a = generateLeagueCalendar(pl, teams, 2026);
    const b = generateLeagueCalendar(pl, teams, 2026, { blocked: new Set(["2030-01-01"]) });
    expect(b).toEqual(a);
  });
});

describe("generateLeagueCalendar fixture draw (11.0)", () => {
  const teams = Array.from({ length: 20 }, (_, i) => `t${i + 1}`);
  const config = { ...LEAGUE_SCHEDULE_CONFIGS[0]!, slug: "prem" };
  /** The run of opponents of one club, in round order. */
  const opponents = (key: string | undefined, club: string) =>
    generateLeagueCalendar(config, teams, 2025, key ? { shuffleKey: key } : {}).rounds
      .flatMap((r) => r.fixtures)
      .filter((f) => f.home === club || f.away === club)
      .map((f) => (f.home === club ? f.away : f.home));

  test("the same key gives the same calendar (a redone day)", () => {
    expect(opponents("save:prem:2026", "t1")).toEqual(opponents("save:prem:2026", "t1"));
  });

  test("another season draws another order of opponents", () => {
    expect(opponents("save:prem:2026", "t1")).not.toEqual(opponents("save:prem:2027", "t1"));
    expect(opponents("save:prem:2026", "t1")).not.toEqual(opponents(undefined, "t1"));
  });

  test("a drawn calendar keeps every pairing and the venue rules", () => {
    const fixtures = generateLeagueCalendar(config, teams, 2025, { shuffleKey: "save:prem:2026" }).rounds.flatMap((r) => r.fixtures);
    const pairs = new Map<string, number>();
    for (const f of fixtures) pairs.set(`${f.home}>${f.away}`, (pairs.get(`${f.home}>${f.away}`) ?? 0) + 1);
    for (const a of teams) for (const b of teams) if (a !== b) expect(pairs.get(`${a}>${b}`)).toBe(1);
    for (const t of teams) {
      const seq = [...fixtures].sort((a, b) => a.round - b.round).filter((f) => f.home === t || f.away === t).map((f) => f.home === t);
      let run = 1;
      for (let i = 1; i < seq.length; i++) {
        run = seq[i] === seq[i - 1] ? run + 1 : 1;
        expect(run).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe("generateLeagueCalendar midweekUntil (Brazilian state championships)", () => {
  const teams = Array.from({ length: 20 }, (_, i) => `t${i}`);
  const base = { slug: "x", seasonStartMMDD: "01-27", seasonEndMMDD: "12-01", crossYear: false, matchDays: [3, 6, 0], baseWeekOffset: 3 };
  const config = { ...base, midweekUntil: "03-07" };
  const dow = (d: string) => new Date(d + "T12:00:00Z").getUTCDay();
  const dayMs = (d: string) => Date.parse(d + "T12:00:00Z");
  const datesOf = (c: typeof base, blocked?: ReadonlySet<string>) =>
    generateLeagueCalendar(c, teams, 2027, blocked ? { blocked } : {}).rounds.map((r) => r.fixtures[0]!.date);
  const blocked = new Set([
    "2027-02-03", "2027-02-04", "2027-02-17", "2027-02-25",
    ...Array.from({ length: 9 }, (_, i) => `2027-03-${String(22 + i).padStart(2, "0")}`),
  ]);

  const checkRule = (dates: string[]) => {
    expect(dates.length).toBe(38);
    expect(dates[0]! >= "2027-01-27").toBe(true);
    expect(dates.at(-1)! <= "2027-12-01").toBe(true);
    for (let i = 1; i < dates.length; i++) expect(dayMs(dates[i]!) - dayMs(dates[i - 1]!)).toBeGreaterThanOrEqual(3 * 86_400_000);
    const before = dates.filter((d) => d <= "2027-03-07");
    expect(before.length).toBeGreaterThan(0);
    for (const d of before) expect([3, 4]).toContain(dow(d));
    expect(dates.some((d) => d > "2027-03-07" && (dow(d) === 6 || dow(d) === 0))).toBe(true);
  };

  test("rounds on or before the cutoff are Wednesday or Thursday", () => {
    checkRule(datesOf(config));
  });

  test("the same with blocked days: midweek before the cutoff, never on a blocked day", () => {
    const dates = datesOf(config, blocked);
    checkRule(dates);
    for (const d of dates) expect(blocked.has(d)).toBe(false);
  });

  test("without midweekUntil the calendar is the one of before", () => {
    expect(datesOf(base)).toEqual(["2027-01-30","2027-02-07","2027-02-17","2027-02-24","2027-03-03","2027-03-13","2027-03-21","2027-03-28","2027-04-07","2027-04-14","2027-04-24","2027-05-02","2027-05-09","2027-05-19","2027-05-26","2027-06-05","2027-06-12","2027-06-20","2027-06-30","2027-07-07","2027-07-14","2027-07-24","2027-08-01","2027-08-08","2027-08-18","2027-08-25","2027-09-04","2027-09-12","2027-09-19","2027-09-29","2027-10-06","2027-10-16","2027-10-23","2027-10-31","2027-11-10","2027-11-17","2027-11-27","2027-12-01"]);
    const fifa = countryBlockedDays("Brazil", "2027-01-01", "2028-12-31");
    expect(datesOf(base, fifa)).toEqual(["2027-01-30","2027-02-06","2027-02-13","2027-02-20","2027-02-27","2027-03-06","2027-03-13","2027-03-20","2027-04-07","2027-04-14","2027-04-21","2027-04-28","2027-05-05","2027-05-12","2027-05-19","2027-05-26","2027-06-02","2027-06-06","2027-06-26","2027-06-30","2027-07-07","2027-07-14","2027-07-21","2027-07-28","2027-08-04","2027-08-11","2027-08-18","2027-08-25","2027-09-01","2027-09-19","2027-09-26","2027-10-03","2027-10-10","2027-10-27","2027-11-03","2027-11-10","2027-11-14","2027-12-01"]);
  });
});
