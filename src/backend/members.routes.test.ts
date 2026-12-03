import { afterAll, describe, expect, test } from "bun:test";
import { advanceOneDay } from "@/backend/advanceDay";
import { devAutoLogin } from "@/backend/auth/AuthService";
import { apiRoutes } from "@/backend/routes";
import { saveService } from "@/backend/SaveService";
import { ownSolo } from "@/backend/testing/seatFixtures";
import type { ClubMembersView } from "@/backend/membersRoutes";

/** Club members: the view, the settings, the campaign and the monthly fees in the ledger (`.claude/rules/game/members.md`). */
describe("club members", () => {
  let saveId = "";
  afterAll(async () => {
    if (saveId) await saveService.deleteSave(saveId);
  });

  test("view, settings, campaign once a season, fees on day 1", async () => {
    const meta = await saveService.createSave({
      leagueSlug: "premier_league", leagueName: "Premier League",
      clubId: "33", clubName: "Test", clubColors: ["#000000", "#ffffff"],
    });
    saveId = meta.id;
    const { user, session } = devAutoLogin("members@test.local");
    const other = devAutoLogin("members-other@test.local");
    await ownSolo(saveId, user.id);
    const seatId = (await saveService.listSeats(saveId))[0]!.seatId;
    const call = (path: string, token: string, method = "GET", body?: unknown) => {
      const handler = apiRoutes[path as keyof typeof apiRoutes] as unknown as (r: Request) => Promise<Response>;
      const url = path.replace(":saveId", saveId);
      return handler(Object.assign(
        new Request(`http://localhost${url}`, {
          method, headers: { cookie: `fs_session=${token}`, "content-type": "application/json" },
          ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        }),
        { params: { saveId } },
      ));
    };

    expect((await call("/api/saves/:saveId/club-members", other.session.token)).status).toBe(404);
    const view = (await (await call("/api/saves/:saveId/club-members", session.token)).json()) as ClubMembersView;
    expect(view.members.count).toBeGreaterThan(0);
    expect(view.members.count).toBeLessThan(view.capacity);

    expect((await call("/api/saves/:saveId/club-members", session.token, "PUT", { fee: view.fee.max + 1 })).status).toBe(400);
    expect((await call("/api/saves/:saveId/club-members", session.token, "PUT", { discount: 1 })).status).toBe(400);
    const set = await call("/api/saves/:saveId/club-members", session.token, "PUT", { fee: view.fee.default + 2, discount: 0.75 });
    expect(set.status).toBe(200);
    expect(((await set.json()) as ClubMembersView).members.discount).toBe(0.75);

    const squad = (await saveService.getSquadById(saveId, "33"))!;
    await saveService.saveSquadById(saveId, { ...squad, finances: { ...squad.finances!, budget: 50_000_000 } });
    const camp = await call("/api/saves/:saveId/club-members/campaign", session.token, "POST");
    expect(camp.status).toBe(200);
    const { gain, cost } = (await camp.json()) as { gain: number; cost: number };
    expect(gain).toBeGreaterThan(0);
    const afterCamp = (await saveService.getSquadById(saveId, "33"))!;
    expect(afterCamp.members!.count).toBe(view.members.count + gain);
    expect(afterCamp.finances!.budget).toBe(50_000_000 - cost);
    expect(((await (await call("/api/saves/:saveId/club-members/campaign", session.token, "POST")).json()) as { error: string }).error).toBe("alreadyDone");

    const ranking = (await (await call("/api/saves/:saveId/members", session.token)).json()) as { mine: { members: number } | null; total: number };
    expect(ranking.mine?.members).toBe(afterCamp.members!.count);
    expect(ranking.total).toBeGreaterThan(100);

    // Advance to the next day 1: one fee entry in the ledger.
    let paid = false;
    for (let i = 0; i < 35 && !paid; i++) {
      const date = (await saveService.getMeta(saveId))!.currentDate!;
      expect((await advanceOneDay(saveService, saveId)).ok).toBe(true);
      if (date.endsWith("-01")) paid = true;
    }
    expect(paid).toBe(true);
    const seasons = await saveService.listLedgerSeasons(saveId, seatId);
    const entries = (await Promise.all(seasons.map((s) => saveService.getLedger(saveId, s, seatId)))).flat();
    const fees = entries.filter((e) => e.ref?.stage === "members");
    expect(fees.length).toBe(1);
    const now = (await saveService.getSquadById(saveId, "33"))!;
    expect(fees[0]!.amount).toBe(Math.round(now.members!.history!.at(-1)!.count * now.members!.fee));
    // Home games played meanwhile split the crowd into members and the public.
    const games = now.facilities?.attendance ?? [];
    for (const g of games) expect(g.members ?? 0).toBeLessThanOrEqual(g.attendance);
  }, 400_000);
});
