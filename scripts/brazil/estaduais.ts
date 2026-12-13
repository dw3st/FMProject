/**
 * Pure generator of the estaduais pool clubs (`.claude/rules/game/estaduais.md`): real clubs of a 2026 state first
 * division that are in none of the four national series. They live in the tier-5 pool league `brazil_estaduais` and
 * only play their state championship. Squads reuse the Série D builder (`buildSerieDSquad`) one step weaker
 * (`lineLevelsPool`), with the finances of a tier-5 newcomer (`poolFinances`). No I/O: `applyEstaduais.ts` writes.
 */
import { tierIncomeRatio } from "@/Domain/advanceDay/tierFinances";
import type { LineLevels, MoneyFields, SerieDFinances } from "@/../scripts/brazil/serieD";

/** Pool line level = this share of the Série D line average. */
export const POOL_LEVEL_SHARE = 0.85;
/** Money of a pool club: this share of the Série D minimum, then the tier-5 / tier-4 income ratio. */
const NEWCOMER_SHARE = 0.8;

const LINES = ["GK", "Defender", "Midfielder", "Forward"] as const;
const round2 = (v: number) => Math.round(v * 100) / 100;

/** Pool line levels: share of the Série D line averages. */
export function lineLevelsPool(d: LineLevels): LineLevels {
  const out = {} as LineLevels;
  for (const line of LINES) out[line] = round2(POOL_LEVEL_SHARE * d[line]);
  return out;
}

/** 0.8 × Série D minimum × tierIncomeRatio(4, 5) for every money field (the score is kept). */
export function poolFinances(minD: MoneyFields): SerieDFinances {
  const f = NEWCOMER_SHARE * tierIncomeRatio(4, 5);
  const broadcasting = Math.round(minD.broadcasting * f);
  const commercial = Math.round(minD.commercial * f);
  return {
    score: minD.score,
    broadcasting,
    commercial,
    total: broadcasting + commercial,
    budget: Math.round(minD.budget * f),
    followers: Math.round(minD.followers * f),
  };
}
