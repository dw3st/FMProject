import type { ContinentalStageName, CupStageName, Fixture } from "@/types/calendarTypes";
import { isContinentalSlug } from "@/Domain/continental/competitions";
import { isCupSlug } from "@/Domain/cups/cupIds";
import { isEstadualSlug } from "@/Domain/estaduais/ids";

type Translate = (key: string, options?: Record<string, unknown>) => string;

export interface MatchHeadingInput {
  fixture: Pick<Fixture, "competition" | "round" | "leg"> & Partial<Pick<Fixture, "tieId">>;
  /** Display name from `competitionName`. */
  competition: string;
  /** Stage of a cup tie (from the cup meta); undefined until loaded. */
  cupStage?: CupStageName;
  /** Stage / group of a continental tie (from the continental meta); undefined until loaded. */
  continentalStage?: ContinentalStageName;
  continentalGroup?: string;
}

/**
 * One-line match heading shared by the match preview and the live match: league → "Matchday N · X",
 * cup → "<stage> · X", continental → "<group round | stage · leg> · X". Falls back to the plain
 * competition name while a cup/continental stage is still unknown. A national teams' friendly is just
 * "Friendly": its round is a running count of the year's friendlies, not a matchday.
 */
export function matchHeading(input: MatchHeadingInput, t: Translate): string {
  const { fixture, competition } = input;
  if (/^friendly_\d{4}$/.test(fixture.competition)) return t("national.friendly");
  if (isCupSlug(fixture.competition)) {
    return input.cupStage ? `${t(`cups.stage.${input.cupStage}`)} • ${competition}` : competition;
  }
  if (isContinentalSlug(fixture.competition)) {
    const stage = input.continentalStage;
    if (!stage) return competition;
    const leg = fixture.leg === 1 ? t("continental.leg1") : fixture.leg === 2 ? t("continental.leg2") : undefined;
    const phase = stage === "group"
      ? t("continental.groupRound", { group: input.continentalGroup ?? "?", round: fixture.round })
      : stage === "league"
      ? t("continental.leagueRound", { round: fixture.round })
      : [t(`continental.stage.${stage}`), leg].filter(Boolean).join(" · ");
    return `${phase} • ${competition}`;
  }
  if (isEstadualSlug(fixture.competition)) {
    // The knockout legs carry their stage in the tie id ("est_sp_2027_sf_1"); the first phase has none.
    const stage = /_(sf|final)_\d+$/.exec(fixture.tieId ?? "")?.[1];
    const leg = fixture.leg === 1 ? t("estaduais.leg1") : fixture.leg === 2 ? t("estaduais.leg2") : undefined;
    const phase = stage
      ? [t(`estaduais.stage.${stage}`), leg].filter(Boolean).join(" · ")
      : t("estaduais.round", { round: fixture.round });
    return `${phase} • ${competition}`;
  }
  return `${t("leagues.matchday", { round: fixture.round })} • ${competition}`;
}
