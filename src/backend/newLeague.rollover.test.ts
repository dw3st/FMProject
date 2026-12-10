import { afterAll, describe, expect, test } from "bun:test";
import { rm, readdir } from "fs/promises";
import { RUNTIME_DATA_DIR } from "@/backend/runtimeDir";
import { saveService } from "@/backend/SaveService";
import { advanceOneDay } from "@/backend/advanceDay";
import { ensurePyramidLeagues } from "@/backend/newLeagueWorld";

/**
 * A pyramid league added to the world after a save was made is created at its country's rollover
 * (`ensurePyramidLeagues`). Simulated with a league the world has today: it is removed from a fresh save.
 */
async function dropLeague(saveId: string, slug: string) {
  const meta = (await saveService.getMeta(saveId))!;
  await saveService.updateMeta(saveId, { activeLeagues: (meta.activeLeagues ?? []).filter((l) => l.leagueSlug !== slug) });
  await rm(`${RUNTIME_DATA_DIR}/saves/${saveId}/leagues/${slug}`, { recursive: true, force: true });
  await rm(`${RUNTIME_DATA_DIR}/saves/${saveId}/squads/${slug}`, { recursive: true, force: true });
  saveService.dropSquadIndex(saveId);
}

const worldCount = async (slug: string) =>
  (await readdir(new URL(`../Data/squads/${slug}`, import.meta.url))).filter((f) => f.endsWith(".json")).length;

describe("a pyramid league missing from a running save", () => {
  const saves: string[] = [];
  afterAll(async () => {
    for (const id of saves) await saveService.deleteSave(id);
  });

  test("ensurePyramidLeagues recreates it once (squads, managers, activeLeagues)", async () => {
    const meta = await saveService.createSave({
      leagueSlug: "brazil_serie_a", leagueName: "Brasileirão", clubId: "1062", clubName: "Test",
      clubColors: ["#000000", "#ffffff"], manager: { name: "Zé", nationalityIso: "br", backgroundId: "former-player" },
    });
    saves.push(meta.id);
    const year = meta.activeLeagues!.find((l) => l.leagueSlug === "brazil_serie_c")!.year;
    await dropLeague(meta.id, "brazil_serie_c");
    expect((await saveService.getSquadIndex(meta.id)).inLeague("brazil_serie_c")).toHaveLength(0);

    expect(await ensurePyramidLeagues(saveService, meta.id, "Brazil", year)).toEqual(["brazil_serie_c"]);
    const index = await saveService.getSquadIndex(meta.id);
    const ids = index.inLeague("brazil_serie_c").map((t) => t.squadId);
    expect(ids).toHaveLength(await worldCount("brazil_serie_c"));
    const after = (await saveService.getMeta(meta.id))!;
    const state = after.activeLeagues!.find((l) => l.leagueSlug === "brazil_serie_c")!;
    expect(state).toMatchObject({ year, totalRounds: 0, currentRound: 0 });
    const managed = new Set((await saveService.getManagers(meta.id)).map((m) => m.squadId));
    expect(ids.every((id) => managed.has(id))).toBe(true);
    const squad = (await saveService.getSquadById(meta.id, ids[0]!))!;
    expect(squad.players.every((p) => !!p.contract && !!p.seasonLog)).toBe(true);
    expect(typeof squad.wageFactor).toBe("number");

    expect(await ensurePyramidLeagues(saveService, meta.id, "Brazil", year)).toEqual([]);
  }, 120_000);

  test("the country rollover creates it and plays it the next season", async () => {
    const meta = await saveService.createSave({
      leagueSlug: "brazil_serie_a", leagueName: "Brasileirão", clubId: "1062", clubName: "Test",
      clubColors: ["#000000", "#ffffff"], manager: { name: "Zé", nationalityIso: "br", backgroundId: "former-player" },
    });
    saves.push(meta.id);
    const year = meta.activeLeagues!.find((l) => l.leagueSlug === "brazil_serie_c")!.year;
    await dropLeague(meta.id, "brazil_serie_c");
    const today = meta.currentDate!;
    const cur = (await saveService.getMeta(meta.id))!;
    await saveService.updateMeta(meta.id, {
      activeLeagues: cur.activeLeagues!.map((l) => (l.leagueSlug.startsWith("brazil_") ? { ...l, end: today } : l)),
    });

    const out = await advanceOneDay(saveService, meta.id);
    expect(out.ok).toBe(true);

    const after = (await saveService.getMeta(meta.id))!;
    const state = after.activeLeagues!.find((l) => l.leagueSlug === "brazil_serie_c");
    expect(state?.year).toBe(year + 1);
    expect(state!.totalRounds).toBeGreaterThan(0);
    const lmeta = await saveService.getLeagueMeta(meta.id, "brazil_serie_c");
    expect(lmeta?.year).toBe(year + 1);
    // Nothing was played: no archive of the created league's (never played) season.
    expect(await saveService.readLeagueSeasonArchive(meta.id, "brazil_serie_c", year)).toBeNull();
    // No awards and no club-history season row for the season it never played.
    for (const y of [Number(today.slice(0, 4)), Number(today.slice(0, 4)) + 1]) {
      const aw = await saveService.getAwardsYear(meta.id, y);
      expect((aw?.leagues ?? []).some((l) => l.league === "brazil_serie_c")).toBe(false);
    }
    const createdIds = (await readdir(new URL("../Data/squads/brazil_serie_c", import.meta.url))).map((f) => f.replace(".json", ""));
    for (const id of createdIds.slice(0, 5)) {
      const h = await saveService.getClubHistory(meta.id, id);
      expect((h?.seasons ?? []).filter((r) => r.league === "brazil_serie_c")).toHaveLength(0);
    }
    // Its promotion went by strength: the B received clubs from the C (none of whom played).
    const index = await saveService.getSquadIndex(meta.id);
    expect(index.inLeague("brazil_serie_c").length).toBeGreaterThan(0);
    const worldC = (await readdir(new URL("../Data/squads/brazil_serie_c", import.meta.url))).map((f) => f.replace(".json", ""));
    const cInB = index.inLeague("brazil_serie_b").filter((t) => worldC.includes(t.squadId));
    expect(cInB.length).toBeGreaterThan(0);
  }, 300_000);

  test("a save made before the Série D gets it at the Brazilian rollover", async () => {
    const meta = await saveService.createSave({
      leagueSlug: "brazil_serie_a", leagueName: "Brasileirão", clubId: "1062", clubName: "Test",
      clubColors: ["#000000", "#ffffff"], manager: { name: "Zé", nationalityIso: "br", backgroundId: "former-player" },
    });
    saves.push(meta.id);
    // A new career has the Série D: 96 clubs, 22 rounds, the 10 group rounds filled and the knockout empty.
    expect(meta.activeLeagues!.some((l) => l.leagueSlug === "brazil_serie_d")).toBe(true);
    expect((await saveService.getSquadIndex(meta.id)).inLeague("brazil_serie_d")).toHaveLength(96);
    const dMeta = (await saveService.getLeagueMeta(meta.id, "brazil_serie_d"))!;
    expect(dMeta.totalRounds).toBe(22);
    expect(dMeta.groupsKnockout!.groups).toHaveLength(16);
    for (let r = 1; r <= 22; r++) {
      const round = await saveService.getRound(meta.id, "brazil_serie_d", r);
      expect(round?.fixtures.length ?? 0).toBe(r <= 10 ? 48 : 0);
    }
    const year = meta.activeLeagues!.find((l) => l.leagueSlug === "brazil_serie_c")!.year;
    await dropLeague(meta.id, "brazil_serie_d");
    expect(await ensurePyramidLeagues(saveService, meta.id, "Brazil", year)).toEqual(["brazil_serie_d"]);
  }, 120_000);
});
