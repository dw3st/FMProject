/**
 * Estaduais routes (`.claude/rules/game/estaduais.md` → "Rotas"): the states with a championship in the save and one
 * championship (group tables, every fixture, names).
 */
import { saveService, type SaveService } from "@/backend/SaveService";
import { requireSeat } from "@/backend/auth/middleware";
import { playerEstadualSlug } from "@/backend/estaduaisWorld";
import { groupTable, type GroupRow } from "@/Domain/continental/groupTable";
import { estadualSlugOf, isEstadualSlug } from "@/Domain/estaduais/ids";
import { STATE_NAMES, estadualName } from "@/Domain/estaduais/names";
import type { Fixture, LeagueSeasonMeta } from "@/types/calendarTypes";

type Req = Request & { params: Record<string, string> };

/** `GET /api/saves/:id/estaduais`. */
export interface EstaduaisList {
  states: { uf: string; slug: string; name: string }[];
  /** The estadual of the seat's club, or null. */
  mine: string | null;
}

/** `GET /api/saves/:id/estaduais/:slug`. */
export interface EstadualViewData {
  meta:     LeagueSeasonMeta;
  fixtures: Fixture[];
  names:    Record<string, string>;
  groups:   { name: string; rows: GroupRow[] }[];
}

/** The estaduais present in the save, in UF order. */
export async function estaduaisList(service: SaveService, saveId: string): Promise<EstaduaisList["states"]> {
  const out: EstaduaisList["states"] = [];
  for (const uf of Object.keys(STATE_NAMES).sort()) {
    const slug = estadualSlugOf(uf);
    const meta = await service.getLeagueMeta(saveId, slug).catch(() => null);
    if (meta?.state) out.push({ uf, slug, name: estadualName(slug)! });
  }
  return out;
}

/** One estadual: the first-phase tables and every fixture; null when the save has none for the slug. */
export async function estadualView(service: SaveService, saveId: string, slug: string): Promise<EstadualViewData | null> {
  const meta = await service.getLeagueMeta(saveId, slug).catch(() => null);
  const st = meta?.state;
  if (!meta || !st) return null;
  const fixtures = await service.getAllFixturesForLeague(saveId, slug);
  const index = await service.getSquadIndex(saveId);
  const ids = new Set(st.groups.flatMap((g) => g.clubs));
  for (const f of fixtures) { ids.add(f.home); ids.add(f.away); }
  if (st.championId) ids.add(st.championId);
  const names = Object.fromEntries([...ids].map((id) => [id, index.byId(id)?.name ?? id]));
  const firstRounds = st.stages.find((s) => s.name === "first")?.rounds ?? [];
  const firstFx = fixtures.filter((f) => firstRounds.includes(f.round) && !f.tieId);
  const groups = st.groups.map((g) => ({ name: g.name, rows: groupTable(g.clubs, firstFx) }));
  return { meta, fixtures, names, groups };
}

export const estaduaisRoutes = {
  "/api/saves/:saveId/estaduais": async (req: Req) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const saveId = req.params.saveId!;
    const auth = requireSeat(req, saveId);
    if (auth instanceof Response) return auth;
    const seat = await saveService.getSeatMeta(saveId, auth.seatId).catch(() => null);
    const body: EstaduaisList = {
      states: await estaduaisList(saveService, saveId),
      mine: await playerEstadualSlug(saveService, saveId, seat?.clubId),
    };
    return Response.json(body);
  },

  "/api/saves/:saveId/estaduais/:slug": async (req: Req) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId, slug } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    if (!isEstadualSlug(slug ?? "")) return Response.json({ error: "invalid estadual" }, { status: 400 });
    const view = await estadualView(saveService, saveId!, slug!);
    if (!view) return Response.json({ error: "estadual not found" }, { status: 404 });
    return Response.json(view);
  },
};
