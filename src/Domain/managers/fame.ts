import type { ManagerAward } from "@/types/awardTypes";
import type { ManagerTitle } from "@/types/managerTypes";
import { FAME, fameReputation, type FameBand, type ManagerAssets } from "@/Domain/managers/assets";

/**
 * The fame shown on the pages (tester report: a manager with titles and the world award stayed at low fame, because
 * only the belongings counted). The career counts first: the ranking points of every title (promotions too) and the
 * awards, with a shrinking gain (`SCALE`: 300 points ≈ 3,2 of 5); the belongings add on top, up to `FAME.MAX_REPUTATION`.
 */
export const CAREER_FAME = {
  SCALE: 300,
  /** Points of an award, as if it were a title. */
  AWARD_POINTS: { best_manager: 40, world_manager: 150 } as Record<ManagerAward["kind"], number>,
} as const;

export interface FameCareer {
  titles?: readonly Pick<ManagerTitle, "points">[];
  awards?: readonly Pick<ManagerAward, "kind">[];
}

/** Career points: the titles' ranking points plus the awards. */
export function careerFamePoints(c: FameCareer): number {
  const titles = (c.titles ?? []).reduce((s, t) => s + Math.max(0, t.points), 0);
  const awards = (c.awards ?? []).reduce((s, a) => s + (CAREER_FAME.AWARD_POINTS[a.kind] ?? 0), 0);
  return titles + awards;
}

/** Fame points 0..`FAME.MAX_REPUTATION`: career, then the belongings, capped. */
export function managerFamePoints(c: FameCareer, assets?: ManagerAssets, decor?: readonly string[]): number {
  const p = careerFamePoints(c);
  const career = p <= 0 ? 0 : FAME.MAX_REPUTATION * (1 - Math.exp(-p / CAREER_FAME.SCALE));
  return Math.min(FAME.MAX_REPUTATION, career + fameReputation(assets, decor));
}

export function managerFameBand(c: FameCareer, assets?: ManagerAssets, decor?: readonly string[]): FameBand {
  const r = managerFamePoints(c, assets, decor);
  return FAME.BANDS.filter((b) => r >= b).length as FameBand;
}

/** 0..1 share of the full fame (the wage demand of ambitious players). */
export function managerFameShare(c: FameCareer, assets?: ManagerAssets, decor?: readonly string[]): number {
  return managerFamePoints(c, assets, decor) / FAME.MAX_REPUTATION;
}
