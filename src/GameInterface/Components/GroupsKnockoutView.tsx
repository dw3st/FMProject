import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Fixture, LeagueSeasonMeta } from "@/types/calendarTypes";
import type { GroupRow } from "@/Domain/continental/groupTable";
import { GROUPS_KNOCKOUT } from "@/Domain/groupsKnockout/config";
import { SegmentedTabs } from "@/GameInterface/ui/SegmentedTabs";
import { ClubLogo, squadLogoUrl } from "@/GameInterface/Components/ClubLogo";
import { KnockoutTieList, legsByTie } from "@/GameInterface/Components/KnockoutTieList";
import { Icon } from "@/GameInterface/Icons";
import { TABLE_STYLE } from "@/GameInterface/ui/leagueTableStyle";

/** Response of `GET /api/saves/:id/leagues/:slug/groups-knockout`. */
export interface GroupsKnockoutData {
  meta: LeagueSeasonMeta;
  fixtures: Fixture[];
  names: Record<string, string>;
  groups: { name: string; rows: GroupRow[] }[];
}

const GROUP_COLS = "grid-cols-[40px_1fr_32px_40px_40px]";

/** Stage label: the continental names where they exist, the two first rounds of their own. */
function stageKey(name: string): string {
  return name === "r64" || name === "r32" ? `groupsKnockout.stage.${name}` : `continental.stage.${name}`;
}

/** A league with groups and a knockout (Série D): champion band, the group tables, the bracket. */
export function GroupsKnockoutView({ data, myClubId, onClickSquad }: {
  data: GroupsKnockoutData;
  myClubId: string;
  onClickSquad?: (squadId: string) => void;
}) {
  const { t } = useTranslation();
  const gk = data.meta.groupsKnockout!;
  const name = (id: string) => data.names[id] ?? id;
  const vsLabel = t("leagues.vs");
  const anyDrawn = gk.stages.some((s) => s.drawn);
  const [view, setView] = useState<"groups" | "knockout">(anyDrawn ? "knockout" : "groups");

  return (
    <div className="space-y-6">
      {gk.championId && (
        <div className="rounded-lg border border-chart-4/40 bg-chart-4/10 px-4 py-3 text-sm">
          <span className="text-muted-foreground">{t("continental.champion")}: </span>
          <span className="font-bold text-chart-4">{name(gk.championId)}</span>
        </div>
      )}

      <SegmentedTabs
        compact
        tabs={[
          { key: "groups" as const, label: t("continental.groups") },
          { key: "knockout" as const, label: t("continental.knockout") },
        ]}
        active={view}
        onChange={setView}
      />

      {view === "groups" ? (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Icon name="check-circle" size={16} className="text-chart-2" />
            <span>{t("groupsKnockout.qualifyNote", { count: GROUPS_KNOCKOUT.QUALIFY })}</span>
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {data.groups.map((group) => (
              <div key={group.name} className={TABLE_STYLE.shell}>
                <header className="px-3 py-2.5 border-b border-border font-display font-black uppercase text-base leading-none text-foreground">
                  {t("groupsKnockout.group", { name: group.name })}
                </header>
                <div className={`grid ${GROUP_COLS} gap-2 px-3 py-2 ${TABLE_STYLE.head}`}>
                  <div />
                  <div>{t("leagues.club")}</div>
                  <div className="text-center">{t("leagues.matches")}</div>
                  <div className="text-center">{t("leagues.goalDifference")}</div>
                  <div className="text-center">{t("leagues.points")}</div>
                </div>
                <div className={TABLE_STYLE.body}>
                  {group.rows.map((row, idx) => {
                    const qualified = idx < GROUPS_KNOCKOUT.QUALIFY;
                    const mine = row.squadId === myClubId;
                    return (
                      <div
                        key={row.squadId}
                        className={`grid ${GROUP_COLS} gap-2 items-center px-3 py-2 tabular-nums border-l-2 ${
                          qualified ? "border-chart-2" : "border-transparent"
                        } ${mine ? TABLE_STYLE.rowHighlight : ""}`}
                      >
                        <div className="flex items-center justify-center gap-1 font-bold text-muted-foreground">
                          {qualified && <Icon name="check-circle" size={16} className="text-chart-2" />}
                          <span>{idx + 1}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onClickSquad?.(row.squadId)}
                          className="flex items-center gap-2 min-w-0 text-left bg-transparent border-0 p-0 cursor-pointer"
                        >
                          <ClubLogo
                            logoUrl={squadLogoUrl(row.squadId)}
                            title={name(row.squadId)}
                            className="w-8 h-8 rounded-full shrink-0"
                            imgClassName="w-full h-full object-contain"
                          />
                          <span className={`truncate ${mine ? TABLE_STYLE.nameHighlight : TABLE_STYLE.name}`}>{name(row.squadId)}</span>
                        </button>
                        <div className={TABLE_STYLE.number}>{row.mp}</div>
                        <div className={`text-center font-semibold ${row.gd >= 0 ? "text-primary" : "text-destructive"}`}>
                          {row.gd > 0 ? `+${row.gd}` : row.gd}
                        </div>
                        <div className={TABLE_STYLE.key}>{row.pts}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <p className="text-sm text-muted-foreground m-0">{t("groupsKnockout.promotedNote", { count: GROUPS_KNOCKOUT.PROMOTED })}</p>
          {gk.stages.map((stage) => {
            const ties = legsByTie(data.fixtures, stage.rounds);
            return (
              <section key={stage.name} className="rounded-lg border border-border bg-foreground/5">
                <header className="flex items-center justify-between px-4 py-2 border-b border-border">
                  <h4 className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground m-0">{t(stageKey(stage.name))}</h4>
                </header>
                {!stage.drawn || ties.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-muted-foreground m-0">{t("continental.notDrawn")}</p>
                ) : (
                  <KnockoutTieList ties={ties} myClubId={myClubId} name={name} vsLabel={vsLabel} />
                )}
              </section>
            );
          })}
        </section>
      )}
    </div>
  );
}
