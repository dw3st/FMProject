import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { saveService } from "@/backend/SaveService";
import { advanceGroupsKnockoutStages, groupsKnockoutView } from "@/backend/groupsKnockoutWorld";
import { buildGroupsKnockoutSeason } from "@/Domain/groupsKnockout/season";

describe("groups-knockout league on disk", () => {
  let saveId = "";

  beforeAll(async () => {
    const meta = await saveService.createSave({
      leagueSlug: "premier_league", leagueName: "Premier League",
      clubId: "33", clubName: "Test", clubColors: ["#000000", "#ffffff"],
    });
    saveId = meta.id;
  }, 300_000);

  afterAll(async () => {
    if (saveId) await saveService.deleteSave(saveId);
  });

  test("groups end → first knockout stage drawn on disk", async () => {
    const slug = "test_gk";
    const ids = (await saveService.getSquadIndex(saveId)).inLeague("premier_league").slice(0, 12).map((e) => e.squadId);
    const season = buildGroupsKnockoutSeason(
      { slug, seasonStartMMDD: "02-05", seasonEndMMDD: "11-23", crossYear: false, matchDays: [3, 6, 0], baseWeekOffset: 0, format: "groups_knockout" },
      ids, 2027, { stateOf: () => "SP", shuffleKey: "k" },
    );
    const gk = season.meta.groupsKnockout!;
    gk.stages = gk.stages.slice(3); // 8 qualifiers: qf, sf, final
    await saveService.writeLeagueMeta(saveId, season.meta);
    for (const r of season.rounds) {
      const fixtures = r.round <= 10
        ? r.fixtures.map((f) => ({ ...f, played: true, result: { home: 1, away: 0 } }))
        : r.fixtures;
      await saveService.writeRound(saveId, slug, r.round, { ...r, fixtures });
    }
    const out = await advanceGroupsKnockoutStages(saveService, saveId, new Map([[slug, [10]]]));
    expect(out).toEqual([{ slug, championId: undefined }]);
    const meta = await saveService.getLeagueMeta(saveId, slug);
    expect(meta!.groupsKnockout!.stages[0]!.drawn).toBe(true);
    expect(Object.keys(meta!.groupsKnockout!.seeds)).toHaveLength(8);
    expect((await saveService.getRound(saveId, slug, gk.stages[0]!.rounds[0]))!.fixtures).toHaveLength(4);
  }, 60_000);

  test("the view: group tables over the group rounds, names, knockout fixtures", async () => {
    const view = await groupsKnockoutView(saveService, saveId, "test_gk");
    expect(view).not.toBeNull();
    expect(view!.groups).toHaveLength(2);
    for (const g of view!.groups) {
      expect(g.rows).toHaveLength(6);
      expect(g.rows.every((r) => r.mp === 10)).toBe(true);
    }
    expect(view!.fixtures.some((f) => !!f.tieId)).toBe(true);
    for (const f of view!.fixtures) expect(view!.names[f.home]).toBeTruthy();
    expect(await groupsKnockoutView(saveService, saveId, "premier_league")).toBeNull();
  });

  test("a round robin league is left alone", async () => {
    const out = await advanceGroupsKnockoutStages(saveService, saveId, new Map([["premier_league", [1]]]));
    expect(out).toEqual([]);
  });
});
