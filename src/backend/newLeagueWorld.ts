import { fileURLToPath } from "node:url";
import { readdir } from "fs/promises";
import type { SaveService } from "@/backend/SaveService";
import { prepareWorldSquad } from "@/backend/SaveService";
import { pyramidLeagueSlugs } from "@/Domain/season/countryRollover";
import { LEAGUE_SCHEDULE_CONFIGS, leagueSeasonEnd, leagueSeasonStart } from "@/Domain/season/leagueScheduleConfig";
import { buildInitialManagers } from "@/Domain/managers/managers";
import type { LeagueSeasonState } from "@/types/calendarTypes";
import type { ManagerRecord } from "@/types/managerTypes";
import type { Squad } from "@/types/playerTypes";

const DATA_DIR = fileURLToPath(new URL("../Data", import.meta.url));

/** The league state of a league that joins a running save: the ending season `year`, no games. */
export function newLeagueState(slug: string, leagueName: string, year: number): LeagueSeasonState | null {
  const config = LEAGUE_SCHEDULE_CONFIGS.find((c) => c.slug === slug);
  if (!config) return null;
  return {
    leagueSlug: slug, leagueName, year,
    start: leagueSeasonStart(config, year), end: leagueSeasonEnd(config, year),
    totalRounds: 0, currentRound: 0,
  };
}

/** New managers for `squads` (one per club without a manager), ids never colliding with the existing ones. */
export function managersForNewClubs(existing: ManagerRecord[], squads: Squad[], from: string | undefined): ManagerRecord[] {
  const managed = new Set(existing.map((m) => m.squadId));
  const fresh = squads.filter((s) => !managed.has(s.id));
  if (fresh.length === 0) return existing;
  const used = new Set(existing.map((m) => m.id));
  const added = buildInitialManagers(fresh, null, from).map((m) => {
    let id = m.id;
    if (used.has(id)) id = `coach_${m.squadId}`;
    for (let n = 2; used.has(id); n++) id = `coach_${m.squadId}_${n}`;
    used.add(id);
    return id === m.id ? m : { ...m, id };
  });
  return [...existing, ...added];
}

/**
 * Creates, in a running save, the leagues of `country`'s pyramid that the save lacks (a league added to the world
 * after the save was made): copies their squads from the world data, prepared as `createSave` prepares squads
 * (`prepareWorldSquad`, contracts to the end of the season AHEAD, `year + 1`), gives each new club a manager and
 * adds an `activeLeagues` entry for the ending season (`year`, no games). A squad whose id is already in the save is
 * skipped. Idempotent: a league already in `activeLeagues` is never touched. Returns the slugs created.
 *
 * `applyManagers` lets the day advance route the managers through its tracker (one write of `managers.json`).
 */
export async function ensurePyramidLeagues(
  service: SaveService,
  saveId: string,
  country: string,
  year: number,
  opts: { date?: string; applyManagers?: (fn: (m: ManagerRecord[]) => ManagerRecord[]) => Promise<void> } = {},
): Promise<string[]> {
  const { getPyramids, getLeagueData } = await import("@/backend/advanceDay");
  const pyramid = (await getPyramids())[country];
  if (!pyramid) return [];
  const meta = await service.getMeta(saveId);
  if (!meta) return [];
  const active = meta.activeLeagues ?? [];
  const catalog = await getLeagueData();
  let worldLeagues: string[] = [];
  try {
    worldLeagues = (await readdir(`${DATA_DIR}/squads`, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return [];
  }

  const created: string[] = [];
  const newStates: LeagueSeasonState[] = [];
  const newSquads: Squad[] = [];
  for (const slug of pyramidLeagueSlugs(pyramid)) {
    if (active.some((l) => l.leagueSlug === slug)) continue;
    const entry = catalog.find((l) => l.slug === slug);
    const config = LEAGUE_SCHEDULE_CONFIGS.find((c) => c.slug === slug);
    if (!entry || !config || !worldLeagues.includes(slug)) continue;
    const state = newLeagueState(slug, entry.name ?? slug, year);
    if (!state) continue;

    const paths: string[] = [];
    for await (const p of new Bun.Glob("*.json").scan(`${DATA_DIR}/squads/${slug}`)) paths.push(p);
    const homeGames = Math.max(0, paths.length - 1);
    const leagueEnd = leagueSeasonEnd(config, year + 1);
    const candidates: Array<{ leagueSlug: string; stem: string; squad: Squad }> = [];
    for (const p of paths.sort()) {
      const raw = (await Bun.file(`${DATA_DIR}/squads/${slug}/${p}`).json()) as Squad;
      const squad = prepareWorldSquad(raw, { homeGames, leagueEnd });
      candidates.push({ leagueSlug: slug, stem: p.replace(".json", ""), squad });
    }
    await service.addNewSquads(saveId, candidates);
    const index = await service.getSquadIndex(saveId);
    const members = new Set(index.inLeague(slug).map((t) => t.squadId));
    if (members.size < 2) continue;
    newSquads.push(...candidates.map((c) => c.squad).filter((s) => members.has(s.id)));
    newStates.push(state);
    created.push(slug);
  }
  if (created.length === 0) return [];

  const addManagers = (m: ManagerRecord[]) => managersForNewClubs(m, newSquads, opts.date ?? meta.currentDate);
  if (opts.applyManagers) await opts.applyManagers(addManagers);
  else {
    const cur = await service.getManagers(saveId);
    const next = addManagers(cur);
    if (next !== cur) await service.writeManagers(saveId, next);
  }
  await service.updateMeta(saveId, { activeLeagues: [...active, ...newStates] });
  service.dropSquadIndex(saveId);
  return created;
}
