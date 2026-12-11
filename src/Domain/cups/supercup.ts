import type { CupMetaData, Fixture, LeagueCalendarResult } from "@/types/calendarTypes";

/**
 * Supercopa do Brasil: one neutral final on 24 January between the Série A champion and the Copa do
 * Brasil champion of the season before (`.claude/rules/game/cups.md` → "Supercopa do Brasil").
 */
export const SUPERCUP_SLUG = "cup_super_brazil";

export const SUPERCUP = {
  COUNTRY: "Brazil",
  /** Month-day of the final. */
  DATE: "01-24",
} as const;

export function isSupercupSlug(slug: string): boolean {
  return slug === SUPERCUP_SLUG;
}

export interface SupercupClubsInput {
  serieAChampion: string | null;
  serieARunnerUp: string | null;
  cupChampion: string | null;
  /** The two best Série A clubs (by `clubLevel`), best first: fill-in for a missing champion. */
  fallbackTop2: string[];
}

/** The two finalists: Série A champion and Copa champion (runner-up when the same club won both); null without two. */
export function supercupClubs(a: SupercupClubsInput): [string, string] | null {
  const out: string[] = [];
  const add = (id: string | null) => { if (id && !out.includes(id) && out.length < 2) out.push(id); };
  add(a.serieAChampion);
  if (a.cupChampion && a.cupChampion === a.serieAChampion) add(a.serieARunnerUp);
  else add(a.cupChampion);
  for (const id of a.fallbackTop2) add(id);
  return out.length === 2 ? [out[0]!, out[1]!] : null;
}

/** The edition of `year`: meta, the single round with the final, and its date index. */
export function generateSupercup(a: { year: number; clubs: [string, string]; tiers: Record<string, number> }): LeagueCalendarResult {
  const date = `${a.year}-${SUPERCUP.DATE}`;
  const [home, away] = a.clubs;
  const fixture: Fixture = {
    id: `${SUPERCUP_SLUG}_${a.year}_r1_1`, date, competition: SUPERCUP_SLUG, round: 1,
    home, away, played: false, result: null, knockout: true, neutral: true,
  };
  const cup: CupMetaData = {
    country: SUPERCUP.COUNTRY,
    stages: [{ round: 1, name: "final", date, entrants: [home, away], drawn: true }],
    byes: [], tiers: a.tiers, championId: null,
  };
  return {
    meta: { leagueSlug: SUPERCUP_SLUG, year: a.year, start: date, end: date, totalRounds: 1, kind: "cup", cup },
    rounds: [{ leagueSlug: SUPERCUP_SLUG, round: 1, fixtures: [fixture] }],
    dateIndex: { [date]: [1] },
  };
}
