import { advanceGroupsKnockout } from "@/Domain/groupsKnockout/progress";
import { logError } from "@/Logger";
import type { SaveService } from "@/backend/SaveService";
import type { Fixture } from "@/types/calendarTypes";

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
