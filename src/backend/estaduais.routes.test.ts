import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { saveService } from "@/backend/SaveService";
import { apiRoutes } from "@/backend/routes";
import { devAutoLogin } from "@/backend/auth/AuthService";
import { ownSolo } from "@/backend/testing/seatFixtures";
import type { EstaduaisList, EstadualViewData } from "@/backend/estaduaisRoutes";

// Routes of the estaduais (`.claude/rules/game/estaduais.md` → "Rotas").
describe("estaduais routes", () => {
  const club = "121"; // Palmeiras (SP)
  let saveId = "";
  let token = "";
  let other = "";

  beforeAll(async () => {
    const meta = await saveService.createSave({
      leagueSlug: "brazil_serie_a", leagueName: "Brasileirão Série A",
      clubId: club, clubName: "Palmeiras", clubColors: ["#006437", "#ffffff"],
    });
    saveId = meta.id;
    const { user, session } = devAutoLogin("estaduais-routes@test.local");
    await ownSolo(saveId, user.id);
    token = session.token;
    other = devAutoLogin("estaduais-routes-other@test.local").session.token;
  }, 300_000);

  afterAll(async () => {
    if (saveId) await saveService.deleteSave(saveId);
  });

  const call = (path: string, params: Record<string, string>, cookie = token) => {
    const handler = apiRoutes[path as keyof typeof apiRoutes] as (r: Request) => Promise<Response>;
    return handler(Object.assign(
      new Request(`http://localhost${path}`, { headers: { cookie: `fs_session=${cookie}` } }),
      { params },
    ));
  };

  test("lists the states and the player's own estadual", async () => {
    const res = await call("/api/saves/:saveId/estaduais", { saveId });
    expect(res.status).toBe(200);
    const body = (await res.json()) as EstaduaisList;
    expect(body.mine).toBe("est_sp");
    const sp = body.states.find((s) => s.uf === "SP");
    expect(sp).toEqual({ uf: "SP", slug: "est_sp", name: "Campeonato Paulista" });
  });

  test("one estadual: groups with rows over the first phase, names, fixtures", async () => {
    const res = await call("/api/saves/:saveId/estaduais/:slug", { saveId, slug: "est_sp" });
    expect(res.status).toBe(200);
    const body = (await res.json()) as EstadualViewData;
    expect(body.meta.state?.state).toBe("SP");
    expect(body.groups.length).toBe(body.meta.state!.groups.length);
    const clubs = body.meta.state!.groups.flatMap((g) => g.clubs);
    expect(body.groups.flatMap((g) => g.rows.map((r) => r.squadId)).sort()).toEqual([...clubs].sort());
    expect(body.names[club]).toBe("Palmeiras");
    expect(body.fixtures.length).toBeGreaterThan(0);
  });

  test("bad slug 400, unknown estadual 404, non-member 404", async () => {
    expect((await call("/api/saves/:saveId/estaduais/:slug", { saveId, slug: "brazil_serie_a" })).status).toBe(400);
    expect((await call("/api/saves/:saveId/estaduais/:slug", { saveId, slug: "est_zz" })).status).toBe(404);
    expect((await call("/api/saves/:saveId/estaduais", { saveId }, other)).status).toBe(404);
  });
});
