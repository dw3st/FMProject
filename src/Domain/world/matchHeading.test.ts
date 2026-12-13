import { describe, expect, test } from "bun:test";
import { matchHeading } from "@/Domain/world/matchHeading";

const t = (key: string, o?: Record<string, unknown>) => (o ? `${key}:${JSON.stringify(o)}` : key);

describe("matchHeading", () => {
  test("league shows the matchday", () => {
    expect(matchHeading({ fixture: { competition: "premier_league", round: 7 }, competition: "Premier League" }, t))
      .toBe('leagues.matchday:{"round":7} • Premier League');
  });
  test("a national teams' friendly is just \"Friendly\", without the round count", () => {
    expect(matchHeading({ fixture: { competition: "friendly_2035", round: 187 }, competition: "Friendlies 2035" }, t)).toBe("national.friendly");
  });
  test("cup shows the stage, or the name alone while unknown", () => {
    const fixture = { competition: "cup_england", round: 3 };
    expect(matchHeading({ fixture, competition: "FA Cup", cupStage: "qf" }, t)).toBe("cups.stage.qf • FA Cup");
    expect(matchHeading({ fixture, competition: "FA Cup" }, t)).toBe("FA Cup");
  });
  test("continental shows group round or stage with leg", () => {
    const g = matchHeading({ fixture: { competition: "ucl", round: 2 }, competition: "UCL", continentalStage: "group", continentalGroup: "B" }, t);
    expect(g).toContain("continental.groupRound");
    const k = matchHeading({ fixture: { competition: "ucl", round: 9, leg: 2 }, competition: "UCL", continentalStage: "qf" }, t);
    expect(k).toBe("continental.stage.qf · continental.leg2 • UCL");
  });
});

describe("matchHeading (league phase, 12.13)", () => {
  test("a league-phase match shows the round, a play-off match the stage and leg", () => {
    expect(matchHeading({ fixture: { competition: "ucl", round: 5 }, competition: "UCL", continentalStage: "league" }, t))
      .toBe('continental.leagueRound:{"round":5} • UCL');
    expect(matchHeading({ fixture: { competition: "ucl", round: 10, leg: 2 }, competition: "UCL", continentalStage: "playoff" }, t))
      .toBe("continental.stage.playoff · continental.leg2 • UCL");
  });
});

describe("matchHeading (estaduais)", () => {
  test("first phase shows the round, knockouts the stage and leg from the tie id", () => {
    expect(matchHeading({ fixture: { competition: "est_sp", round: 3 }, competition: "Campeonato Paulista" }, t))
      .toBe('estaduais.round:{"round":3} • Campeonato Paulista');
    expect(matchHeading({ fixture: { competition: "est_sp", round: 8, leg: 1, tieId: "est_sp_2027_sf_2" }, competition: "Campeonato Paulista" }, t))
      .toBe("estaduais.stage.sf · estaduais.leg1 • Campeonato Paulista");
    expect(matchHeading({ fixture: { competition: "est_sp", round: 11, leg: 2, tieId: "est_sp_2027_final_1" }, competition: "Campeonato Paulista" }, t))
      .toBe("estaduais.stage.final · estaduais.leg2 • Campeonato Paulista");
  });
});
