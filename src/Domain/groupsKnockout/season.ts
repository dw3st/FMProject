import { firstLegPairings, placeRoundsAroundBlocks } from "@/Domain/season/generateCalendar";
import { generateRestDays } from "@/Domain/season/generateRestDays";
import { leagueSeasonEnd, leagueSeasonStart, type LeagueScheduleConfig } from "@/Domain/season/leagueScheduleConfig";
import { drawRegionalGroups } from "@/Domain/groupsKnockout/groupsDraw";
import { GROUPS_KNOCKOUT, groupRoundCount } from "@/Domain/groupsKnockout/config";
import type {
  Fixture, GroupsKnockoutStage, LeagueCalendarResult, LeagueDateIndex, LeagueSeasonMeta, RoundFixtures,
} from "@/types/calendarTypes";

export interface GroupsKnockoutSeasonOpts {
  stateOf:    (id: string) => string;
  shuffleKey: string;
  blocked?:   ReadonlySet<string>;
}

/** A whole season of a groups-knockout league: groups drawn, group rounds written, knockout rounds dated and empty. */
export function buildGroupsKnockoutSeason(
  config: LeagueScheduleConfig,
  teamIds: readonly string[],
  year: number,
  opts: GroupsKnockoutSeasonOpts,
): LeagueCalendarResult {
  const size = GROUPS_KNOCKOUT.GROUP_SIZE;
  const groups = drawRegionalGroups(teamIds, opts.stateOf, size, `groups:${opts.shuffleKey}`);
  const groupRoundsN = groupRoundCount(size);
  const totalRounds = groupRoundsN + GROUPS_KNOCKOUT.STAGES.length * 2;

  const start = leagueSeasonStart(config, year);
  const end = leagueSeasonEnd(config, year);
  const dates = placeRoundsAroundBlocks(totalRounds, start, end, config, opts.blocked ?? new Set());

  const byRound = new Map<number, Fixture[]>();
  let seq = 0;
  for (const g of groups) {
    const firstLeg = firstLegPairings(g.clubs);
    const legs = [...firstLeg, ...firstLeg.map((round) => round.map(([h, a]) => [a, h] as [string, string]))];
    legs.forEach((pairs, i) => {
      const round = i + 1;
      const list = byRound.get(round) ?? [];
      for (const [home, away] of pairs) {
        seq++;
        list.push({
          id: `fix_${String(seq).padStart(4, "0")}`, date: dates[i]!, competition: config.slug, round,
          home, away, played: false, result: null,
        });
      }
      byRound.set(round, list);
    });
  }

  const rounds: RoundFixtures[] = [];
  for (let r = 1; r <= totalRounds; r++) rounds.push({ leagueSlug: config.slug, round: r, fixtures: byRound.get(r) ?? [] });

  const dateIndex: LeagueDateIndex = {};
  dates.forEach((d, i) => { (dateIndex[d] ??= []).push(i + 1); });

  const stages: GroupsKnockoutStage[] = GROUPS_KNOCKOUT.STAGES.map((name, i) => {
    const r1 = groupRoundsN + i * 2 + 1;
    return { name, rounds: [r1, r1 + 1], dates: [dates[r1 - 1]!, dates[r1]!], drawn: false };
  });

  const meta: LeagueSeasonMeta = {
    leagueSlug: config.slug, year, start, end, totalRounds,
    restDays: generateRestDays(rounds.flatMap((r) => r.fixtures)),
    format: "groups_knockout",
    groupsKnockout: {
      groups, groupRounds: Array.from({ length: groupRoundsN }, (_, i) => i + 1), stages,
      seeds: {}, semifinalists: [], finalists: [], championId: null,
    },
  };
  return { meta, rounds, dateIndex };
}
