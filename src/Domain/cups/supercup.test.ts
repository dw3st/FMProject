import { describe, expect, test } from "bun:test";
import { generateSupercup, isSupercupSlug, SUPERCUP, SUPERCUP_SLUG, supercupClubs } from "@/Domain/cups/supercup";
import { isCupSlug } from "@/Domain/cups/cupIds";
import { competitionName } from "@/Domain/world/labels";
import { hasVar } from "@/Domain/referees/var";

describe("supercupClubs", () => {
  const fallbackTop2 = ["f1", "f2"];

  test("Série A champion against the Copa champion", () => {
    expect(supercupClubs({ serieAChampion: "a", serieARunnerUp: "r", cupChampion: "c", fallbackTop2 })).toEqual(["a", "c"]);
  });

  test("same club won both: the Série A runner-up plays", () => {
    expect(supercupClubs({ serieAChampion: "a", serieARunnerUp: "r", cupChampion: "a", fallbackTop2 })).toEqual(["a", "r"]);
  });

  test("missing Copa champion: filled from the two best Série A clubs", () => {
    expect(supercupClubs({ serieAChampion: "a", serieARunnerUp: "r", cupChampion: null, fallbackTop2 })).toEqual(["a", "f1"]);
    expect(supercupClubs({ serieAChampion: "f1", serieARunnerUp: "r", cupChampion: null, fallbackTop2 })).toEqual(["f1", "f2"]);
  });

  test("first season (no champions): the two best Série A clubs", () => {
    expect(supercupClubs({ serieAChampion: null, serieARunnerUp: null, cupChampion: null, fallbackTop2 })).toEqual(["f1", "f2"]);
  });

  test("never the same club twice; null without two clubs", () => {
    expect(supercupClubs({ serieAChampion: "a", serieARunnerUp: null, cupChampion: "a", fallbackTop2: ["a", "f2"] })).toEqual(["a", "f2"]);
    expect(supercupClubs({ serieAChampion: null, serieARunnerUp: null, cupChampion: null, fallbackTop2: ["x"] })).toBeNull();
  });
});

describe("generateSupercup", () => {
  test("one neutral knockout final on 24/01", () => {
    const cup = generateSupercup({ year: 2027, clubs: ["a", "b"], tiers: { a: 1, b: 1 } });
    expect(cup.meta.leagueSlug).toBe(SUPERCUP_SLUG);
    expect(cup.meta.start).toBe("2027-01-24");
    expect(cup.meta.end).toBe("2027-01-24");
    expect(cup.meta.kind).toBe("cup");
    expect(cup.meta.cup?.country).toBe(SUPERCUP.COUNTRY);
    expect(cup.meta.cup?.format).toBeUndefined();
    expect(cup.meta.cup?.stages).toEqual([{ round: 1, name: "final", date: "2027-01-24", entrants: ["a", "b"], drawn: true }]);
    expect(cup.rounds).toHaveLength(1);
    const f = cup.rounds[0]!.fixtures;
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ home: "a", away: "b", knockout: true, neutral: true, competition: SUPERCUP_SLUG, date: "2027-01-24" });
    expect(cup.dateIndex).toEqual({ "2027-01-24": [1] });
  });

  test("slug is a cup slug, never a country cup", () => {
    expect(isCupSlug(SUPERCUP_SLUG)).toBe(true);
    expect(isSupercupSlug(SUPERCUP_SLUG)).toBe(true);
    expect(isSupercupSlug("cup_brazil")).toBe(false);
  });
});


describe("Supercopa display and VAR", () => {
  test("named Supercopa do Brasil in both languages, with VAR", () => {
    expect(competitionName(SUPERCUP_SLUG, [], "en")).toBe("Supercopa do Brasil");
    expect(competitionName(SUPERCUP_SLUG, [], "pt-BR")).toBe("Supercopa do Brasil");
    expect(hasVar({ competition: SUPERCUP_SLUG, cupStage: "final" })).toBe(true);
  });
});
