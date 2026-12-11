import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { saveService } from "@/backend/SaveService";
import { apiRoutes } from "@/backend/routes";
import { devAutoLogin } from "@/backend/auth/AuthService";
import { ownSolo } from "@/backend/testing/seatFixtures";
import { nextClubOfficialDate, seatMatchDates } from "@/backend/advanceUntil";
import { playerEstadualSlug } from "@/backend/estaduaisWorld";
import { estadualSlugOf } from "@/Domain/estaduais/ids";
import type { Fixture } from "@/types/calendarTypes";

// The player's estadual (`.claude/rules/game/estaduais.md`): a Série A club of São Paulo plays the Paulista, which
// enters his calendar and stops the fast advance.
describe("the player's estadual", () => {
  const club = "121"; // Palmeiras (SP)
  const sp = estadualSlugOf("SP");
  let saveId = "";
  let seatId = "";
  let token = "";

  beforeAll(async () => {
    const meta = await saveService.createSave({
      leagueSlug: "brazil_serie_a", leagueName: "Brasileirão Série A",
      clubId: club, clubName: "Palmeiras", clubColors: ["#006437", "#ffffff"],
    });
    saveId = meta.id;
    seatId = meta.seatId;
    const { user, session } = devAutoLogin("estadual-player@test.local");
    await ownSolo(saveId, user.id);
    token = session.token;
  }, 300_000);

  afterAll(async () => {
    if (saveId) await saveService.deleteSave(saveId);
  });

  test("playerEstadualSlug finds the club's state championship", async () => {
    expect(await playerEstadualSlug(saveService, saveId, club)).toBe(sp);
    expect(await playerEstadualSlug(saveService, saveId, "no-such-club")).toBeNull();
    expect(await playerEstadualSlug(saveService, saveId, null)).toBeNull();
  });

  test("GET /api/saves/:id lists the club's Paulista games in the calendar", async () => {
    const handler = apiRoutes["/api/saves/:id"] as (r: Request) => Promise<Response>;
    const res = await handler(Object.assign(
      new Request(`http://localhost/api/saves/${saveId}`, { headers: { cookie: `fs_session=${token}` } }),
      { params: { id: saveId } },
    ));
    const body = (await res.json()) as { season?: { calendar?: Fixture[] } };
    const est = (body.season?.calendar ?? []).filter((f) => f.competition === sp);
    expect(est.length).toBeGreaterThan(0);
    expect(est.every((f) => f.home === club || f.away === club)).toBe(true);
  }, 120_000);

  test("the fast advance stops on the first estadual game", async () => {
    const save = await saveService.getMeta(saveId);
    const from = save!.currentDate!;
    const round1 = await saveService.getAllFixturesForLeague(saveId, sp);
    const first = round1.filter((f) => !f.played && (f.home === club || f.away === club) && f.date >= from)
      .map((f) => f.date).sort()[0]!;
    expect(first).toBeTruthy();
    const next = await nextClubOfficialDate(saveService, saveId, "brazil_serie_a", club, from);
    // The estadual starts before the Série A (01-27): the next official game is an estadual one.
    expect(next).toBe(first);
    expect(await seatMatchDates(saveService, saveId, seatId, from)).toContain(first);
  });
});
