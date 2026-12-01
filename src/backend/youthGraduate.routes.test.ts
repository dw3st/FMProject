import { ownSolo } from "@/backend/testing/seatFixtures";
import { afterAll, describe, expect, test } from "bun:test";
import { saveService } from "@/backend/SaveService";
import { apiRoutes } from "@/backend/routes";
import { devAutoLogin } from "@/backend/auth/AuthService";
import { generateIntake } from "@/Domain/youth/youth";

describe("youth graduate route", () => {
  let saveId = "";
  afterAll(async () => {
    if (saveId) await saveService.deleteSave(saveId);
  });

  test("promote+sell lists the player, release frees him, a bad action is 400", async () => {
    const meta = await saveService.createSave({
      leagueSlug: "premier_league", leagueName: "Premier League",
      clubId: "33", clubName: "Test", clubColors: ["#000000", "#ffffff"],
    });
    saveId = meta.id;
    const { user, session } = devAutoLogin("youth-graduate@test.local");
    const seatId = await ownSolo(saveId, user.id);
    const ref = (await saveService.resolveSquadId(saveId, meta.clubId))!;
    const full0 = (await saveService.getSquad(saveId, ref.leagueSlug, ref.clubSlug))!;
    const squad = { ...full0, players: full0.players.slice(0, 25) };
    const intake = generateIntake({ saveId, squad, year: 2027, nextSeasonEnd: "2028-05-31" })
      .map((p) => ({ ...p, graduating: { until: "2099-01-01" } }));
    await saveService.saveSquad(saveId, ref.leagueSlug, ref.clubSlug, { ...squad, youth: intake });

    const key = "/api/saves/:saveId/youth/:playerId/graduate";
    const post = (id: string, body: unknown) => {
      const handler = apiRoutes[key as keyof typeof apiRoutes] as (r: Request) => Promise<Response>;
      return handler(Object.assign(
        new Request(`http://localhost/api/saves/${saveId}/youth/${id}/graduate`, { method: "POST", headers: { cookie: `fs_session=${session.token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) }),
        { params: { saveId, playerId: id } },
      ));
    };

    expect((await post(intake[0]!.id, { action: "nope" })).status).toBe(400);
    expect((await post("missing", { action: "release" })).status).toBe(404);

    expect((await post(intake[0]!.id, { action: "sell" })).status).toBe(200);
    const after = (await saveService.getSquad(saveId, ref.leagueSlug, ref.clubSlug))!;
    const promoted = after.players.find((p) => p.id === intake[0]!.id)!;
    expect(promoted).toBeDefined();
    expect(promoted.graduating).toBeUndefined();
    expect((after.youth ?? []).some((p) => p.id === intake[0]!.id)).toBe(false);
    const market = await saveService.getMarket(saveId, seatId);
    expect(market!.playerSellList.some((c) => c.playerId === intake[0]!.id)).toBe(true);

    expect((await post(intake[1]!.id, { action: "release" })).status).toBe(200);
    const free = await saveService.getFreeAgents(saveId);
    expect(free.some((f) => f.player.id === intake[1]!.id)).toBe(true);
  }, 60000);
});
