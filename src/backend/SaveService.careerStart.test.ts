import { afterAll, describe, expect, test } from "bun:test";
import { saveService } from "@/backend/SaveService";

// A calendar-year career starts on 06/01 of its season year (the Copa do Brasil opens then); a cross-year
// career keeps its league's start (`careerStartFor`).
describe("createSave: the career's first day", () => {
  const ids: string[] = [];
  afterAll(async () => { for (const id of ids) await saveService.deleteSave(id); });

  test("a Brazilian career starts on 06/01", async () => {
    const save = await saveService.createSave({
      leagueSlug: "brazil_serie_a", leagueName: "Brasileirão Série A",
      clubId: "127", clubName: "Club", clubColors: ["#c8102e", "#000000"],
    });
    ids.push(save.id);
    const league = save.activeLeagues!.find((l) => l.leagueSlug === "brazil_serie_a")!;
    expect(save.currentDate).toBe(`${league.year}-01-06`);
    expect(save.careerStart).toBe(save.currentDate);
    expect(league.start > save.currentDate!).toBe(true);
  }, 300_000);

  test("a Premier League career starts on its league's start", async () => {
    const save = await saveService.createSave({
      leagueSlug: "premier_league", leagueName: "Premier League",
      clubId: "33", clubName: "Club", clubColors: ["#c8102e", "#000000"],
    });
    ids.push(save.id);
    const league = save.activeLeagues!.find((l) => l.leagueSlug === "premier_league")!;
    expect(save.currentDate).toBe(league.start);
    expect(save.careerStart).toBe(league.start);
  }, 300_000);
});
