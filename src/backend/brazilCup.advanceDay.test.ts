import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { saveService } from "@/backend/SaveService";
import { runBufferedDay } from "@/backend/advanceDay";
import { advanceCupStages } from "@/backend/cupWorld";
import { applyLateCupTitle } from "@/backend/clubHistoryWorld";
import { emptyClubHistory } from "@/Domain/clubHistory/clubHistory";
import { cupSlugOf } from "@/Domain/cups/cupIds";
import type { LeagueSeasonMeta } from "@/types/calendarTypes";

// A Brazilian career plays the 128-club Copa do Brasil (`.claude/rules/game/cups.md`): stage 1 on 06/01 with the
// clubs below Série C, stage 2 drawn the day stage 1 ends, with Série C joining.
describe("Copa do Brasil on disk", () => {
  let saveId = "";
  const slug = cupSlugOf("Brazil");

  beforeAll(async () => {
    const meta = await saveService.createSave({
      leagueSlug: "brazil_serie_a", leagueName: "Brasileirão Série A",
      clubId: "127", clubName: "Club", clubColors: ["#c8102e", "#000000"],
    });
    saveId = meta.id;
  }, 300_000);

  afterAll(async () => {
    if (saveId) await saveService.deleteSave(saveId);
  });

  test("generated in the Brazil format, stage 1 on 06/01 without Séries A, B and C", async () => {
    const meta = (await saveService.getLeagueMeta(saveId, slug)) as LeagueSeasonMeta;
    expect(meta.cup?.format).toBe("brazil");
    const rounds = new Set(meta.cup!.stages.flatMap((s) => s.rounds ?? [s.round]));
    expect(rounds.size).toBe(13);
    const stage1 = meta.cup!.stages[0]!;
    expect(stage1.date).toBe(`${meta.year}-01-06`);
    const r1 = await saveService.getRound(saveId, slug, 1);
    expect(r1!.fixtures).toHaveLength(32);
    const index = await saveService.getSquadIndex(saveId);
    const top = new Set(["brazil_serie_a", "brazil_serie_b", "brazil_serie_c"].flatMap((l) => index.inLeague(l).map((e) => e.squadId)));
    for (const f of r1!.fixtures) {
      expect(top.has(f.home)).toBe(false);
      expect(top.has(f.away)).toBe(false);
    }
  });

  test("stage 1 played on 06/01, stage 2 drawn with 28 ties including Série C", async () => {
    const save = await saveService.getMeta(saveId);
    expect(save?.currentDate?.endsWith("-01-06")).toBe(true);
    const out = await runBufferedDay(saveId);
    expect(out.ok).toBe(true);
    const r1 = await saveService.getRound(saveId, slug, 1);
    expect(r1!.fixtures.every((f) => f.played)).toBe(true);
    const meta = (await saveService.getLeagueMeta(saveId, slug)) as LeagueSeasonMeta;
    expect(meta.cup!.stages[1]!.drawn).toBe(true);
    const r2 = await saveService.getRound(saveId, slug, 2);
    expect(r2!.fixtures).toHaveLength(28);
    const serieC = new Set((await saveService.getSquadIndex(saveId)).inLeague("brazil_serie_c").map((e) => e.squadId));
    expect(r2!.fixtures.some((f) => serieC.has(f.home) || serieC.has(f.away))).toBe(true);
  }, 300_000);

  test("a complete first leg writes the aggregate on the second leg", async () => {
    const meta = (await saveService.getLeagueMeta(saveId, slug)) as LeagueSeasonMeta;
    const r32 = meta.cup!.stages.find((s) => s.name === "r32")!;
    const [r1, r2] = r32.rounds!;
    const r1Fixtures = (await saveService.getRound(saveId, slug, 1))!.fixtures;
    const [a, b] = [r1Fixtures[0]!.home, r1Fixtures[0]!.away];
    const base = { competition: slug, tieId: "tie_x", knockout: true as const };
    await saveService.writeLeagueMeta(saveId, {
      ...meta, cup: { ...meta.cup!, stages: meta.cup!.stages.map((s) => (s === r32 ? { ...s, drawn: true } : s)) },
    });
    await saveService.writeRound(saveId, slug, r1!, { leagueSlug: slug, round: r1!, fixtures: [
      { ...base, id: "l1", date: r32.dates![0]!, round: r1!, home: a, away: b, leg: 1, played: true, result: { home: 2, away: 1 } },
    ] });
    await saveService.writeRound(saveId, slug, r2!, { leagueSlug: slug, round: r2!, fixtures: [
      { ...base, id: "l2", date: r32.dates![1]!, round: r2!, home: b, away: a, leg: 2, played: false, result: null },
    ] });
    await advanceCupStages(saveService, saveId, new Map([[slug, [r1!]]]));
    const leg2 = (await saveService.getRound(saveId, slug, r2!))!.fixtures[0]!;
    expect(leg2.aggregate).toEqual({ home: 1, away: 2 });
  });

  test("a Copa won after the rollover goes into the season just closed (club row and players' rows)", async () => {
    const squad = (await saveService.getSquadById(saveId, "127"))!;
    const p = squad.players[0]!;
    const row = {
      season: "2030", squadId: "127", clubName: "Club", league: "brazil_serie_a", apps: 30, goals: 1, assists: 0,
      avgRating: 6.8, cupApps: 5, cupGoals: 0, contApps: 0, contGoals: 0, yellowCards: 0, redCards: 0, injuries: 0,
      daysInjured: 0, titles: [] as string[],
    };
    await saveService.saveSquadById(saveId, { ...squad, players: [{ ...p, history: [row] }, ...squad.players.slice(1)] });
    await saveService.writeClubHistory(saveId, {
      ...emptyClubHistory("127"),
      seasons: [{ season: "2030", league: "brazil_serie_a", tier: 1, position: 4, played: 38, won: 18, drawn: 10, lost: 10, gf: 50, ga: 40, points: 64, titles: [] }],
      scorers: { [p.id]: { name: p.name, goals: 1, apps: 30, assists: 0 } },
    });
    const ok = await applyLateCupTitle({ service: saveService, saveId, squadId: "127", season: "2030", title: `cup:${slug}` });
    expect(ok).toBe(true);
    const hist = (await saveService.getClubHistory(saveId, "127"))!;
    expect(hist.seasons[0]!.titles).toEqual([`cup:${slug}`]);
    expect(hist.scorers[p.id]!.titles).toBe(1);
    const after = (await saveService.getSquadById(saveId, "127"))!.players.find((x) => x.id === p.id)!;
    expect(after.history![0]!.titles).toEqual([`cup:${slug}`]);
    expect(await applyLateCupTitle({ service: saveService, saveId, squadId: "127", season: "2031", title: `cup:${slug}` })).toBe(false);
  });
});
