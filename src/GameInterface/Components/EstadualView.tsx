import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { EstaduaisList, EstadualViewData } from "@/backend/estaduaisRoutes";
import { ESTADUAIS } from "@/Domain/estaduais/config";
import { ClubLogo, squadLogoUrl } from "@/GameInterface/Components/ClubLogo";
import { KnockoutTieList, legsByTie } from "@/GameInterface/Components/KnockoutTieList";
import { RescheduledNote } from "@/GameInterface/Components/RescheduledNote";
import { SelectCombobox } from "@/GameInterface/Components/SelectCombobox";
import { Icon } from "@/GameInterface/Icons";
import { TABLE_STYLE } from "@/GameInterface/ui/leagueTableStyle";

const GROUP_COLS = "grid-cols-[40px_1fr_32px_40px_40px]";

/** One state championship: champion band, the first-phase table(s), the semifinals and the final. */
export function EstadualView({ data, myClubId, onClickSquad }: {
  data: EstadualViewData;
  myClubId: string;
  onClickSquad?: (squadId: string) => void;
}) {
  const { t } = useTranslation();
  const st = data.meta.state!;
  const name = (id: string) => data.names[id] ?? id;
  const vsLabel = t("leagues.vs");
  const league = st.format === "league";
  const qualify = league ? ESTADUAIS.SEMIFINALISTS : ESTADUAIS.SEMIFINALISTS / st.groups.length;
  const rescheduled = data.fixtures
    .filter((f) => f.rescheduledFrom)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6">
      {st.championId && (
        <div className="rounded-lg border border-chart-4/40 bg-chart-4/10 px-4 py-3 text-sm">
          <span className="text-muted-foreground">{t("estaduais.champion")}: </span>
          <span className="font-bold text-chart-4">{name(st.championId)}</span>
        </div>
      )}

      <section className="space-y-3">
        <h3 className="font-display font-black uppercase text-xl leading-none m-0">{t("estaduais.firstPhase")}</h3>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Icon name="check-circle" size={16} className="text-chart-2" />
          <span>{t(league ? "estaduais.qualifyLeague" : "estaduais.qualifyGroups", { count: qualify })}</span>
        </div>
        <div className={`grid gap-3 ${data.groups.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {data.groups.map((group) => (
            <div key={group.name} className={TABLE_STYLE.shell}>
              {!league && (
                <header className="px-3 py-2.5 border-b border-border font-display font-black uppercase text-base leading-none text-foreground">
                  {t("estaduais.group", { name: group.name })}
                </header>
              )}
              <div className={`grid ${GROUP_COLS} gap-2 px-3 py-2 ${TABLE_STYLE.head}`}>
                <div />
                <div>{t("leagues.club")}</div>
                <div className="text-center">{t("leagues.matches")}</div>
                <div className="text-center">{t("leagues.goalDifference")}</div>
                <div className="text-center">{t("leagues.points")}</div>
              </div>
              <div className={TABLE_STYLE.body}>
                {group.rows.map((row, idx) => {
                  const qualified = idx < qualify;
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

      {st.stages.filter((s) => s.name !== "first").map((stage) => {
        const ties = legsByTie(data.fixtures, stage.rounds);
        return (
          <section key={stage.name} className="rounded-lg border border-border bg-foreground/5">
            <header className="flex items-center justify-between px-4 py-2 border-b border-border">
              <h4 className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground m-0">
                {t(`estaduais.stage.${stage.name}`)}
              </h4>
            </header>
            {!stage.drawn || ties.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted-foreground m-0">{t("estaduais.notDrawn")}</p>
            ) : (
              <KnockoutTieList ties={ties} myClubId={myClubId} name={name} vsLabel={vsLabel} />
            )}
          </section>
        );
      })}

      {rescheduled.length > 0 && (
        <section className="space-y-2">
          <h4 className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground m-0">
            {t("estaduais.rescheduled")}
          </h4>
          <ul className="rounded-lg border border-border divide-y divide-border m-0 p-0 list-none">
            {rescheduled.map((f) => {
              const mine = f.home === myClubId || f.away === myClubId;
              return (
                <li key={f.id} className={`flex flex-wrap items-center gap-x-3 px-4 py-2 text-sm ${mine ? "bg-primary/10" : ""}`}>
                  <span className="tabular-nums">
                    {name(f.home)} {f.played && f.result ? `${f.result.home}–${f.result.away}` : vsLabel} {name(f.away)}
                  </span>
                  <RescheduledNote from={f.rescheduledFrom} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/** The Estadual tab of the Leagues screen: a state selector (default the player's state, else SP) and the view. */
export function EstadualTab({ saveId, myClubId, onClickSquad }: {
  saveId: string;
  myClubId: string;
  onClickSquad?: (squadId: string) => void;
}) {
  const { t } = useTranslation();
  const [list, setList] = useState<EstaduaisList | null>(null);
  const [listError, setListError] = useState(false);
  const [slug, setSlug] = useState<string | null>(null);
  const [data, setData] = useState<EstadualViewData | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setListError(false);
    fetch(`/api/saves/${saveId}/estaduais`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<EstaduaisList>;
      })
      .then((l) => {
        if (cancelled) return;
        setList(l);
        const fallback = l.states.find((s) => s.uf === "SP")?.slug ?? l.states[0]?.slug ?? null;
        setSlug((cur) => cur ?? l.mine ?? fallback);
      })
      .catch(() => { if (!cancelled) setListError(true); });
    return () => { cancelled = true; };
  }, [saveId]);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setData(null);
    setMissing(false);
    setError(false);
    fetch(`/api/saves/${saveId}/estaduais/${slug}`)
      .then((r) => {
        if (r.status === 404) {
          if (!cancelled) setMissing(true);
          return null;
        }
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<EstadualViewData>;
      })
      .then((d) => { if (!cancelled && d) setData(d); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [saveId, slug]);

  if (listError) return <p className="text-destructive text-sm p-6">{t("warnings.errors.loadFailed")}</p>;
  if (!list) return <p className="text-muted-foreground text-sm p-6">{t("estaduais.loading")}</p>;
  if (list.states.length === 0) return <p className="text-muted-foreground text-sm p-6">{t("estaduais.noneAtAll")}</p>;

  return (
    <div className="space-y-4">
      <SelectCombobox
        label={t("estaduais.state")}
        labelId="estadual-state"
        value={slug ?? ""}
        onChange={(v) => setSlug(v)}
        options={list.states.map((s) => ({ value: s.slug, label: `${s.name} · ${s.uf}` }))}
        leadingIcon={<Icon name="trophy" className="w-4 h-4 text-primary shrink-0" aria-hidden />}
        className="w-full max-w-sm"
      />
      {error ? (
        <p className="text-destructive text-sm p-6">{t("warnings.errors.loadFailed")}</p>
      ) : missing ? (
        <p className="text-muted-foreground text-sm p-6">{t("estaduais.none")}</p>
      ) : data ? (
        <EstadualView data={data} myClubId={myClubId} onClickSquad={onClickSquad} />
      ) : (
        <p className="text-muted-foreground text-sm p-6">{t("estaduais.loading")}</p>
      )}
    </div>
  );
}
