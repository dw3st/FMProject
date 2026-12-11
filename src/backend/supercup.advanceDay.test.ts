import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { saveService } from "@/backend/SaveService";
import { getLeagueData, getPyramids, runBufferedDay } from "@/backend/advanceDay";
import { createSupercup, playerSupercupSlug } from "@/backend/cupWorld";
import { SUPERCUP_SLUG } from "@/Domain/cups/supercup";
import type { LeagueSeasonMeta } from "@/types/calendarTypes";

// The Supercopa do Brasil (`.claude/rules/game/cups.md`): one neutral final on 24/01, the two best Série A clubs in
// the first season.
describe("Supercopa do Brasil on disk", () => {
  let saveId = "";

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

  test("created with the save: one neutral knockout final on 24/01 between two Série A clubs", async () => {
    const save = await saveService.getMeta(saveId);
    const meta = (await saveService.getLeagueMeta(saveId, SUPERCUP_SLUG)) as LeagueSeasonMeta;
    expect(meta.kind).toBe("cup");
    expect(meta.cup?.format).toBeUndefined();
    const date = `${meta.year}-01-24`;
    expect(date >= save!.currentDate!).toBe(true);
    const r1 = await saveService.getRound(saveId, SUPERCUP_SLUG, 1);
    expect(r1!.fixtures).toHaveLength(1);
    const f = r1!.fixtures[0]!;
    expect(f.date).toBe(date);
    expect(f.knockout).toBe(true);
    expect(f.neutral).toBe(true);
    const serieA = new Set((await saveService.getSquadIndex(saveId)).inLeague("brazil_serie_a").map((e) => e.squadId));
    expect(serieA.has(f.home)).toBe(true);
    expect(serieA.has(f.away)).toBe(true);
    expect(f.home).not.toBe(f.away);
    expect(await playerSupercupSlug(saveService, saveId, f.home)).toBe(SUPERCUP_SLUG);
    expect(await playerSupercupSlug(saveService, saveId, "no-such-club")).toBeNull();
  });

  test("played on 24/01: a champion and a pending title", async () => {
    const meta = (await saveService.getLeagueMeta(saveId, SUPERCUP_SLUG)) as LeagueSeasonMeta;
    const date = `${meta.year}-01-24`;
    for (let i = 0; i < 40; i++) {
      const save = await saveService.getMeta(saveId);
      if (save!.currentDate! > date) break;
      const out = await runBufferedDay(saveId);
      expect(out.ok).toBe(true);
    }
    const after = (await saveService.getLeagueMeta(saveId, SUPERCUP_SLUG)) as LeagueSeasonMeta;
    const champ = after.cup!.championId;
    expect(champ).toBeTruthy();
    const save = await saveService.getMeta(saveId);
    expect(save!.pendingTitles?.[champ!]).toContain(`cup:${SUPERCUP_SLUG}`);
  }, 600_000);

  test("no Supercopa when 24/01 is already past", async () => {
    const meta = (await saveService.getLeagueMeta(saveId, SUPERCUP_SLUG)) as LeagueSeasonMeta;
    const out = await createSupercup({
      service: saveService, saveId, year: meta.year + 1, index: await saveService.getSquadIndex(saveId),
      catalog: await getLeagueData(), pyramids: await getPyramids(), cupChampion: null,
      minDate: `${meta.year + 1}-02-01`,
    });
    expect(out).toBeNull();
  });
});
