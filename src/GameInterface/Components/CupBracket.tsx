import { RescheduledNote } from "@/GameInterface/Components/RescheduledNote";
import { useTranslation } from "react-i18next";
import type { Fixture, LeagueSeasonMeta } from "@/types/calendarTypes";
import { KnockoutTieList, legsByTie } from "@/GameInterface/Components/KnockoutTieList";
import { cupStageDates, cupStageEntryTier, cupStageRounds, isTwoLegStage } from "@/Domain/cups/cupView";

export interface CupBracketData {
  meta: LeagueSeasonMeta;
  fixtures: Fixture[];
  names: Record<string, string>;
}

/** "2027-02-24" → "24/02". */
const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/**
 * Stage-by-stage list of a national cup: date(s), ties, results (with extra time / penalties), champion.
 * Two-leg stages (Copa do Brasil) show each tie on one line with both legs and the aggregate.
 * `tierLeagueName` names the league of a pyramid tier for the "clubs join here" line.
 */
export function CupBracket({ data, myClubId, tierLeagueName }: {
  data: CupBracketData;
  myClubId: string;
  tierLeagueName?: (tier: number) => string | null;
}) {
  const { t } = useTranslation();
  const cup = data.meta.cup!;
  const name = (id: string) => data.names[id] ?? id;
  const vsLabel = t("leagues.vs");
  const entryLine = (tier: number) => {
    const league = tierLeagueName?.(tier) ?? null;
    return league ? t("cups.entryLeague", { league }) : t("cups.entryTier", { tier });
  };

  return (
    <div className="space-y-4">
      {cup.championId && (
        <div className="rounded-lg border border-chart-4/40 bg-chart-4/10 px-4 py-3 text-sm">
          <span className="text-muted-foreground">{t("cups.champion")}: </span>
          <span className="font-bold text-chart-4">{name(cup.championId)}</span>
        </div>
      )}
      {[...cup.stages].reverse().map((stage) => {
        const twoLeg = isTwoLegStage(stage);
        const ties = twoLeg ? [] : data.fixtures.filter((f) => f.round === stage.round);
        const tieLegs = twoLeg ? legsByTie(data.fixtures, cupStageRounds(stage)) : [];
        const [firstDate, secondDate] = cupStageDates(stage);
        const entryTier = cupStageEntryTier(cup, stage);
        return (
          <section key={stage.round} className="rounded-lg border border-border bg-foreground/5">
            <header className="px-4 py-2 border-b border-border">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display font-black uppercase text-xl leading-none m-0">{t(`cups.stage.${stage.name}`)}</h3>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {twoLeg && secondDate
                    ? t("cups.legDates", { first: dayMonth(firstDate!), second: dayMonth(secondDate) })
                    : stage.date}
                </span>
              </div>
              {entryTier !== null && <p className="text-sm text-muted-foreground mt-1 mb-0">{entryLine(entryTier)}</p>}
            </header>
            {!stage.drawn ? (
              <p className="px-4 py-3 text-sm text-muted-foreground">{t("cups.notDrawn")}</p>
            ) : twoLeg ? (
              <KnockoutTieList ties={tieLegs} myClubId={myClubId} name={name} vsLabel={vsLabel} />
            ) : (
              <ul className="divide-y divide-border">
                {ties.map((f) => {
                  const mine = f.home === myClubId || f.away === myClubId;
                  const pens = f.decider?.penalties;
                  return (
                    <li
                      key={f.id}
                      className={`grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-2 text-sm ${mine ? "bg-primary/10" : ""}`}
                    >
                      <span className="truncate text-right">{name(f.home)}</span>
                      <span className="tabular-nums text-center text-foreground min-w-16">
                        {f.played && f.result ? `${f.result.home} – ${f.result.away}` : "vs"}
                        {pens && (
                          <span className="block text-sm text-muted-foreground">
                            {t("cups.pens", { home: pens.home, away: pens.away })}
                          </span>
                        )}
                        {f.decider && !pens && <span className="block text-sm text-muted-foreground">{t("cups.aet")}</span>}
                        {f.neutral && <span className="block text-sm text-muted-foreground">{t("cups.neutral")}</span>}
                        {f.rescheduledFrom && <span className="block"><RescheduledNote from={f.rescheduledFrom} /></span>}
                      </span>
                      <span className="truncate">{name(f.away)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
