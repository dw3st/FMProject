import { advanceGroupsKnockout } from "@/Domain/groupsKnockout/progress";
import { logError } from "@/Logger";
import type { SaveService } from "@/backend/SaveService";
import { groupTable, type GroupRow } from "@/Domain/continental/groupTable";
import type { Fixture, LeagueSeasonMeta } from "@/types/calendarTypes";

/**
 * After the day's rounds: advance every groups-knockout league that played a round today (seeds and first stage
 * when the groups end, aggregate on leg 2, next stage or champion after leg 2). Round robin leagues are skipped.
 */
export async function advanceGroupsKnockoutStages(
  service: SaveService,
  saveId: string,
  playedRounds: ReadonlyMap<string, number[]>,
): Promise<{ slug: string; championId?: string }[]> {
  const out: { slug: string; championId?: string }[] = [];
  for (const [slug, rounds] of playedRounds) {
    let meta = await service.getLeagueMeta(saveId, slug);
    if (!meta || meta.format !== "groups_knockout" || !meta.groupsKnockout) continue;
    const byRound = new Map<number, Fixture[]>();
    for (let r = 1; r <= meta.totalRounds; r++) byRound.set(r, (await service.getRound(saveId, slug, r))?.fixtures ?? []);
    let championId: string | undefined;
    let changed = false;
    for (const played of [...rounds].sort((a, b) => a - b)) {
      const res = advanceGroupsKnockout(meta, byRound, played);
      if (!res) continue;
      changed = true;
      for (const w of res.writes) {
        await service.writeRound(saveId, slug, w.round, w);
        byRound.set(w.round, w.fixtures);
      }
      meta = res.meta;
      for (const e of res.events) {
        if (e.kind === "undecidedTie") logError("groupsKnockout", `save ${saveId}: ${slug} ${e.stage} tie ${e.tieId} undecided`);
        if (e.kind === "champion") championId = e.squadId;
      }
    }
    if (!changed) continue;
    await service.writeLeagueMeta(saveId, meta);
    out.push({ slug, championId });
  }
  return out;
}

/** `GET /api/saves/:id/leagues/:slug/groups-knockout`: the groups with their tables and the knockout fixtures. */
export interface GroupsKnockoutView {
  meta:     LeagueSeasonMeta;
  fixtures: Fixture[];
  names:    Record<string, string>;
  groups:   { name: string; rows: GroupRow[] }[];
}

/** The view of a groups-knockout league; null for a league without a format (or unknown). */
export async function groupsKnockoutView(service: SaveService, saveId: string, slug: string): Promise<GroupsKnockoutView | null> {
  const meta = await service.getLeagueMeta(saveId, slug);
  if (!meta?.format || !meta.groupsKnockout) return null;
  const gk = meta.groupsKnockout;
  const fixtures = await service.getAllFixturesForLeague(saveId, slug);
  const index = await service.getSquadIndex(saveId);
  const ids = new Set(gk.groups.flatMap((g) => g.clubs));
  for (const f of fixtures) { ids.add(f.home); ids.add(f.away); }
  if (gk.championId) ids.add(gk.championId);
  const names = Object.fromEntries([...ids].map((id) => [id, index.byId(id)?.name ?? id]));
  const groupFixtures = fixtures.filter((f) => gk.groupRounds.includes(f.round) && !f.tieId);
  const groups = gk.groups.map((g) => ({ name: g.name, rows: groupTable(g.clubs, groupFixtures) }));
  return { meta, fixtures, names, groups };
}
