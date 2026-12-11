import { generateLeagueCalendar } from "@/Domain/season/generateCalendar";
import { buildGroupsKnockoutSeason } from "@/Domain/groupsKnockout/season";
import { clubStateOf } from "@/Domain/world/clubStates";
import { leagueSeasonEnd, leagueSeasonStart, type LeagueScheduleConfig } from "@/Domain/season/leagueScheduleConfig";
import type { LeagueCalendarResult } from "@/types/calendarTypes";

/** A season calendar in the league's format (double round robin, groups and knockout, or a pool with no games). */
export function buildSeasonCalendar(
  config: LeagueScheduleConfig,
  teamIds: string[],
  year: number,
  opts: { blocked?: ReadonlySet<string>; shuffleKey?: string; stateOf?: (id: string) => string } = {},
): LeagueCalendarResult {
  if (config.format === "pool") {
    return {
      meta: {
        leagueSlug: config.slug,
        year,
        start: leagueSeasonStart(config, year),
        end: leagueSeasonEnd(config, year),
        totalRounds: 0,
        format: "pool",
      },
      rounds: [],
      dateIndex: {},
    };
  }
  if (config.format === "groups_knockout") {
    return buildGroupsKnockoutSeason(config, teamIds, year, {
      stateOf: opts.stateOf ?? clubStateOf,
      shuffleKey: opts.shuffleKey ?? `${config.slug}:${year}`,
      blocked: opts.blocked,
    });
  }
  return generateLeagueCalendar(config, teamIds, year, { blocked: opts.blocked, shuffleKey: opts.shuffleKey });
}
